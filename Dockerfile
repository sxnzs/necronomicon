# Builds Necronomicon and packs it with the website files. Works on x86-64 and ARM64.
#
#   docker build -t necronomicon .
#   docker run -i --rm necronomicon                                                              MCP, for an agent to start
#   docker run --rm --init -p 127.0.0.1:8787:8787 necronomicon serve --remote --bind-all         website, API and MCP

FROM ubuntu:24.04@sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09 AS build
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates clang curl git lld && rm -rf /var/lib/apt/lists/*
ARG BLOOD_VERSION=0.0.24
ARG BLOOD_SHA256_AMD64=e17a873659d8efbc8b772a50fdfda5d4caa34918f03d69b7bbc519028aceda94
ARG BLOOD_SHA256_ARM64=668b100fa33ad18a6ecd06977bf758c0c24eccdcdf2ea8f813d37d83c7f483d9
WORKDIR /blood
RUN set -eu; \
    case "$(uname -m)" in \
      x86_64) name=linux-x86_64; sum=$BLOOD_SHA256_AMD64 ;; \
      aarch64) name=linux-arm64; sum=$BLOOD_SHA256_ARM64 ;; \
      *) echo "Blood does not support $(uname -m)" >&2; exit 1 ;; \
    esac; \
    curl -fsSL --retry 3 -o blood.tar.gz "https://github.com/anomalyco/blood/releases/download/v$BLOOD_VERSION/blood-$BLOOD_VERSION-$name.tar.gz"; \
    echo "$sum  blood.tar.gz" | sha256sum -c -; \
    tar -xzf blood.tar.gz; rm blood.tar.gz
ENV PATH=/blood/bin:/blood:$PATH
WORKDIR /src
COPY . .
# x86-64 keeps it running on processors without the newest instructions.
RUN set -eu; \
    if [ "$(uname -m)" = x86_64 ]; then export BLOOD_CPU=x86-64; fi; \
    blood pkg fetch; \
    blood build app.main --release --opt 3 --lto thin -o /out/necronomicon; \
    blood build wasm --target wasm32 --emit cdylib --release --opt 3 -o /src/site/necronomicon.wasm

# Only glibc, certificates and a user without rights.
FROM gcr.io/distroless/cc-debian12:nonroot@sha256:9dac0a79194e45a7da0158a9c6da57b217585af0786db3845d1f0ec1a0dd182f
LABEL org.opencontainers.image.source="https://github.com/sxnzs/necronomicon" \
      org.opencontainers.image.description="An index of projects written in Blood, for people and agents" \
      org.opencontainers.image.licenses="MIT"
WORKDIR /app
COPY --from=build /out/necronomicon ./
COPY --from=build /src/site ./site
COPY LICENSE ./
EXPOSE 8787
ENTRYPOINT ["/app/necronomicon"]
CMD ["mcp", "--remote"]
