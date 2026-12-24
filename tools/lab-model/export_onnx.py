"""Export a Deep Layers checkpoint to the ONNX file the project lab runs.

The browser downloads the file, so its size matters more than anything: the
training-only optimizer state is left out and every large weight is stored as
int8 with one scale per output channel. The graph turns them back to float32
through ``Cast`` and ``Mul`` on constants, which ONNX Runtime folds while it
loads the model: inference runs in plain float32 on every backend, WebGPU
without ``shader-f16`` and WASM included.

The input is fixed at 384x512 (the lab's 4:3 stage): static shapes let the
runtime fold every shape computation.

Usage (see README.md in this folder)::

    python export_onnx.py --repo ~/Desktop/projects/deep_layers \
        --checkpoint models/nll/resunet_nll/best_model.keras \
        --output ../../frontend/public/media/models/resunet-nll-v1.onnx
"""

import argparse
import importlib
import os
import sys
from pathlib import Path

# Metal has a broken ReLU kernel and the export needs no GPU.
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import numpy as np
import onnx
import onnxruntime as ort
import tensorflow as tf
import tf2onnx
from onnx import TensorProto, helper, numpy_helper

# Modules of the repository that register the custom layers of its models.
LAYER_MODULES = (
    "norm_utils",
    "nll_layers",
    "residual_head",
    "efficientnet_unet",
    "unet_restormer",
    "unet_v2",
)
INPUT_SHAPE = (1, 384, 512, 3)
OPSET = 17
# Smaller tensors (biases, normalisation) stay float32: nothing to gain.
MIN_QUANTIZED_SIZE = 4096
# Largest mean difference from the Keras output accepted, on a 0-1 scale.
MAX_MEAN_ERROR = 0.01


def load_model(repo: Path, checkpoint: Path) -> tf.keras.Model:
    """Load a checkpoint with the custom layers its repository registers."""
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(repo))
    for module in LAYER_MODULES:
        importlib.import_module(f"scripts.{module}")
    return tf.keras.models.load_model(repo / checkpoint, compile=False)


def to_onnx(model: tf.keras.Model) -> onnx.ModelProto:
    """Convert to float32 ONNX with a static input."""
    signature = tf.TensorSpec(INPUT_SHAPE, tf.float32, name="rgb")

    @tf.function(input_signature=[signature])
    def predict(rgb: tf.Tensor) -> tf.Tensor:
        return tf.identity(model(rgb, training=False), name="mu_log_b")

    proto, _ = tf2onnx.convert.from_function(
        predict, input_signature=[signature], opset=OPSET
    )
    # EfficientNet's normalisation constants are folded into the graph but stay
    # listed as inputs. The checker rejects the file if a node still needs one.
    del proto.graph.input[1:]
    return proto


def quantize_weights(proto: onnx.ModelProto) -> onnx.ModelProto:
    """Store the large weights as int8, one scale per output channel (axis 0)."""
    graph = proto.graph
    kept, nodes = [], []
    for tensor in graph.initializer:
        array = numpy_helper.to_array(tensor)
        if array.dtype != np.float32 or array.size < MIN_QUANTIZED_SIZE:
            kept.append(tensor)
            continue
        axes = tuple(range(1, array.ndim))
        scale = np.abs(array).max(axis=axes, keepdims=True) / 127
        scale = np.where(scale == 0, 1, scale).astype(np.float32)
        quantized = np.round(array / scale).astype(np.int8)
        name = tensor.name
        kept += [
            numpy_helper.from_array(quantized, f"{name}_int8"),
            numpy_helper.from_array(scale, f"{name}_scale"),
        ]
        nodes += [
            helper.make_node(
                "Cast", [f"{name}_int8"], [f"{name}_float"], to=TensorProto.FLOAT
            ),
            helper.make_node("Mul", [f"{name}_float", f"{name}_scale"], [name]),
        ]
    all_nodes = nodes + list(graph.node)
    del graph.initializer[:], graph.node[:]
    graph.initializer.extend(kept)
    graph.node.extend(all_nodes)
    onnx.checker.check_model(proto)
    return proto


def mean_error(model: tf.keras.Model, path: Path, repo: Path) -> float:
    """Mean difference of the predicted IR from Keras on a real photo."""
    photo = tf.io.decode_image(
        (repo / "assets/examples/GT01_RGB.png").read_bytes(),
        channels=3,
        expand_animations=False,
    )
    _, height, width, _ = INPUT_SHAPE
    rgb = tf.image.resize(photo, (height, width), antialias=True)[None] / 255.0
    expected = model(rgb, training=False).numpy()
    session = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    actual = session.run(None, {session.get_inputs()[0].name: rgb.numpy()})[0]
    return float(np.abs(expected[..., 0] - actual[..., 0]).mean())


def main() -> None:
    """Export, quantize and check one checkpoint."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    repo = args.repo.expanduser()

    tf.config.set_visible_devices([], "GPU")
    model = load_model(repo, args.checkpoint)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    onnx.save(quantize_weights(to_onnx(model)), args.output)

    error = mean_error(model, args.output, repo)
    size = args.output.stat().st_size
    print(f"{args.output}: {size} bytes, mean error {error:.4f}")
    if error > MAX_MEAN_ERROR:
        args.output.unlink()
        raise SystemExit(f"Mean error above {MAX_MEAN_ERROR}: file removed.")


if __name__ == "__main__":
    main()
