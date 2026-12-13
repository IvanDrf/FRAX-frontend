#!/usr/bin/env bash
set -eu
umask 077
source .env

mkdir -p .certs
if [[ ! -f .certs/ca.key ]]; then
  openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 365 \
    -subj '/CN=FRAX Lab 7 Local CA' -addext 'basicConstraints=critical,CA:TRUE,pathlen:0' \
    -addext 'keyUsage=critical,keyCertSign,cRLSign' -keyout .certs/ca.key -out .certs/ca.crt
fi

openssl req -new -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
  -subj "/CN=$LAN_IP" -keyout "$TLS_KEY" -out .certs/server.csr

openssl x509 -req -in .certs/server.csr -CA .certs/ca.crt -CAkey .certs/ca.key \
  -CAcreateserial -days 90 -out "$TLS_CERT" -extfile /dev/stdin <<EXT
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature
extendedKeyUsage=serverAuth
subjectAltName=DNS:localhost,IP:127.0.0.1,IP:$LAN_IP
EXT

openssl verify -CAfile .certs/ca.crt -verify_ip "$LAN_IP" "$TLS_CERT"
