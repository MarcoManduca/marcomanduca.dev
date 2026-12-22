# Base image pinned to a patch release and its multi-arch index digest, so
# rebuilds are reproducible. Bump both together (docker buildx imagetools
# inspect python:<tag>).

# --- Build stage: install locked dependencies into an isolated prefix --------
FROM python:3.12.16-slim@sha256:d348349087e79cfc52b4a3eda389c62ff9cee8f71f01cafb9e0f4e3e7eb70c14 AS builder

WORKDIR /build

# requirements.lock pins every runtime dependency (transitive included) with
# hashes; --require-hashes refuses anything not in the lock.
COPY requirements.lock ./

RUN pip install --no-cache-dir --require-hashes --prefix=/install -r requirements.lock

# --- Runtime stage: slim image, non-root user, no build tooling --------------
FROM python:3.12.16-slim@sha256:d348349087e79cfc52b4a3eda389c62ff9cee8f71f01cafb9e0f4e3e7eb70c14 AS runtime

# AWS Lambda Web Adapter: lets the unmodified Uvicorn server run on Lambda
# behind API Gateway (HTTP API) and CloudFront: it translates the Lambda event
# into a local HTTP request.
# It is a Lambda extension and is inert outside Lambda, so the exact same
# image still runs locally and in docker-compose. AWS_LWA_PORT must match the
# port Uvicorn binds; the readiness path gates cold-start traffic on /health.
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:1.1.0@sha256:17cfd08eff1dfea3f6a9a1e9c65fdac80aa4919b6085e746615530f43f57d2f1 /lambda-adapter /opt/extensions/lambda-adapter
ENV AWS_LWA_PORT=8000
ENV AWS_LWA_READINESS_CHECK_PATH=/api/v1/health

RUN addgroup --system app && adduser --system --ingroup app app

WORKDIR /app

COPY --from=builder /install /usr/local
COPY src ./src
# Lambda's filesystem is read-only, so Python cannot cache bytecode at run
# time and would recompile src/ on every cold start. unchecked-hash: the
# image never changes, so the .pyc files are used without stat checks.
RUN python -m compileall -q --invalidation-mode unchecked-hash src

USER app

EXPOSE 8000

# No access log: it would write client addresses, and API Gateway already logs
# every request without them.
CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
