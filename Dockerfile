## be build
FROM golang:1.27 AS build_be
ARG VERSION
WORKDIR /src
COPY . .
RUN  go build -ldflags "-X main.Version=$VERSION" -o /cmd/bignats-web ./cmd/server/main.go

## frontend build
FROM --platform=$BUILDPLATFORM node:22 AS build_fe
WORKDIR /frontend
COPY ./frontend .
RUN npm ci
RUN npm run build

### production image
FROM alpine:3
WORKDIR /
# Install deps
RUN apk add libc6-compat

# Create regular Bignats user account
RUN addgroup -g 1001 bignats && \
    adduser -u 1001 -D bignats -G bignats -s /bin/sh

# Copy the needed binary from the builder stage
COPY --from=build_be /cmd/bignats-web /cmd/bignats-web
COPY --from=build_fe /frontend/dist /frontend/dist
RUN chown -R bignats:bignats /cmd/bignats-web /frontend

COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 31411/tcp
ENTRYPOINT ["/entrypoint.sh"]
