# Lab model export

`export_onnx.py` turns a [Deep Layers](https://github.com/MarcoManduca/deep_layers)
checkpoint into the ONNX file that visitors run in their browser, in the lab
of the project page ("Try it on your own photo"). All 15 trained models are
offered there:

| Models | Checkpoint | ONNX, int8 weights |
|---|---|---|
| `unet`, `unet_nll`, `unet_residual` | 373 MB | 31 MB |
| `attention_unet`, `attention_unet_nll` | 377 MB | 32 MB |
| `resunet`, `resunet_nll` | 390 MB | 33 MB |
| `unet_v2` | 452 MB | 38 MB |
| `unet_dilated` | 480 MB | 40 MB |
| `unet_restormer` | 499 MB | 42 MB |
| `unet_v2_dilated` | 559 MB | 47 MB |
| `efficientnet_unet`, `_ft`, `_nll`, `_nll_ft` | 69–101 MB | 9 MB |

Checkpoints include the optimizer state. The mean error on the predicted IR
is at most 0.0015 (0–1 scale, against Keras). The `_nll` models have a second
output channel, the uncertainty.

The weights are stored as int8 and turned back to float32 while the model
loads, so it runs the same on WebGPU and WebAssembly. The script refuses a file
that strays more than 0.01 from Keras.

## Export

In a throwaway environment, on top of the one that trained the model
(TensorFlow 2.16, Keras 3.15):

```bash
pip install --no-deps tf2onnx==1.17.0 onnx==1.17.0 onnxruntime==1.32.0 ml_dtypes==0.3.2
python export_onnx.py --repo ~/Desktop/projects/deep_layers \
  --checkpoint models/nll/resunet_nll/best_model.keras \
  --output ../../frontend/public/media/models/resunet-nll-v1.onnx
```

The `_nll` checkpoints are in `models/nll/`, the others in
`models/deterministic/`. File names use `-` for `_`.

`frontend/public/media/` is gitignored: locally, Vite and the Docker stack
serve the file from there.

## Publish

In production `/media/models/*` comes from the media bucket. Files are cached
forever, so a new model needs a new name (`-v2`):

```bash
aws s3 cp ../../frontend/public/media/models/ \
  "s3://$(terraform -chdir=../../infra/terraform output -raw media_bucket_name)/models/" \
  --recursive --exclude "*" --include "*-v1.onnx" \
  --content-type application/octet-stream \
  --cache-control "public,max-age=31536000,immutable"
```

Publish the files before the content that names them, or visitors get an error
when they load a model. Then list the models in the `lab` JSON of the
project's `/admin` form (`backend/seed/data/projects/deep-layers.json` has the
same block); the first is preselected:

```json
"inference": {
  "models": [
    {
      "name": "resunet_nll",
      "model_url": "/media/models/resunet-nll-v1.onnx",
      "download_mb": 40,
      "uncertainty": true,
      "description": { "it": "...", "en": "..." }
    }
  ]
}
```

`download_mb` is what the visitor is told: the model plus the 7 MB runtime.
`uncertainty` groups the models in the menu, and must match their output.
Without `inference`, the lab only shows its ready-made samples.

The models inherit the CC BY-NC-SA 4.0 licence of Deep Layers.
