# Base image pinned to a patch release and its multi-arch index digest, so
# rebuilds are reproducible. Bump both together (docker buildx imagetools
# inspect python:<tag>).

# --- Build stage: install locked dependencies into an isolated prefix --------
FROM python:3.12.16-slim@sha256:5b5fe805d367f8f5a359ded6ab2652b7f9a206453ee6ee789c0045ba6ec15016 AS builder

WORKDIR /build

# requirements.lock pins every runtime dependency (transitive included) with
# hashes; --require-hashes refuses anything not in the lock.
COPY requirements.lock ./

RUN pip install --no-cache-dir --require-hashes --prefix=/install -r requirements.lock

# --- Runtime stage: slim image, non-root user, no build tooling --------------
FROM python:3.12.16-slim@sha256:5b5fe805d367f8f5a359ded6ab2652b7f9a206453ee6ee789c0045ba6ec15016 AS runtime

# AWS Lambda Web Adapter: lets the unmodified Uvicorn server run on Lambda
# behind API Gateway (HTTP API) and CloudFront: it translates the Lambda event
# into a local HTTP request.
# It is a Lambda extension and is inert outside Lambda, so the exact same
# image still runs locally and in docker-compose. AWS_LWA_PORT must match the
# port Uvicorn binds; the readiness path gates cold-start traffic on /health.
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:0.8.4@sha256:e2653f741cd15851ba4f13f3cc47d29f2d14377c7d11737bfa272baa1b569007 /lambda-adapter /opt/extensions/lambda-adapter
ENV AWS_LWA_PORT=8000
ENV AWS_LWA_READINESS_CHECK_PATH=/api/v1/health

# Debian security fixes the official python image does not ship yet:
#   zstd    CVE-2026-124851 (uninitialized buffer read)
#   glibc   CVE-2026-136270 (privilege escalation)
#   openssl CVE-2026-107494, CVE-2026-124709 (QUIC denial of service)
#   shadow  CVE-2026-150246 (local privilege escalation)
# Upgrade only those packages, pinned for reproducible builds. Drop a package
# once the base image includes its fix (dpkg-query -W <package> in the image),
# and the whole layer once none is left.
RUN apt-get update \
    && apt-get install -y --no-install-recommends --only-upgrade \
        libzstd1=1.5.7+dfsg-1+deb13u1 \
        libc6=2.41-12+deb13u6 \
        libc-bin=2.41-12+deb13u6 \
        libssl3t64=3.5.10-1~deb13u1 \
        openssl=3.5.10-1~deb13u1 \
        openssl-provider-legacy=3.5.10-1~deb13u1 \
        login.defs=1:4.17.5-0+deb13u1 \
        passwd=1:4.17.5-0+deb13u1 \
    && rm -rf /var/lib/apt/lists/*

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
