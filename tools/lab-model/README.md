# Lab model export

`export_onnx.py` turns a [Deep Layers](https://github.com/MarcoManduca/deep_layers)
checkpoint into the ONNX file that visitors run in their browser, in the lab
of the project page ("Try it on your own photo").

| | `resunet_nll` |
|---|---|
| Keras checkpoint | 390 MB (optimizer state included) |
| ONNX file, int8 weights | 33 MB |
| Mean error on the predicted IR | 0.0015 (0–1 scale, against Keras) |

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

`frontend/public/media/` is gitignored: locally, Vite and the Docker stack
serve the file from there.

## Publish

In production `/media/models/*` comes from the media bucket. Files are cached
forever, so a new model needs a new name (`-v2`):

```bash
aws s3 cp ../../frontend/public/media/models/resunet-nll-v1.onnx \
  "s3://$(terraform -chdir=../../infra/terraform output -raw media_bucket_name)/models/" \
  --content-type application/octet-stream \
  --cache-control "public,max-age=31536000,immutable"
```

Then point the project at it, in the `lab` JSON of its `/admin` form
(`backend/seed/data/projects/deep-layers.json` has the same block):

```json
"inference": { "model_url": "/media/models/resunet-nll-v1.onnx", "download_mb": 40 }
```

`download_mb` is what the visitor is told: the model plus the 7 MB runtime.
Without `inference`, the lab only shows its ready-made samples.

The model inherits the CC BY-NC-SA 4.0 licence of Deep Layers.
