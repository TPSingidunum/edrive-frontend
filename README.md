# edrive-frontend

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
bun install
```

### Compile and Hot-Reload for Development

```sh
bun dev
```

### Type-Check, Compile and Minify for Production

```sh
bun run build
```

### Lint with [ESLint](https://eslint.org/)

```sh
bun lint
```

## Token Manager decryption

Decrypted downloads call the Token Manager with:

```http
GET https://localhost:8443/api/decrypt/file/{fileId}
```

The frontend does not send a `token` query parameter and does not guess token names. The existing `Authorization` header is forwarded unchanged.

The Token Manager/backend contract expects the encrypted backend download endpoint:

```http
GET /api/storage/download/file/{fileId}
```

to return the envelope metadata in response headers:

- `X-Envelope-Key`
- `X-Envelope-IV`
- `X-Key-Id`

The frontend only downloads the decrypted blob returned by the Token Manager. It does not parse envelope headers or decrypt content in the browser. Failed decrypt requests log the `fileId`, status code, and correlation id when the Token Manager returns one.

## Certificate registration

The Token Manager token list returns names and key ids:

```http
GET https://localhost:8443/api/tokens
```

```json
[
  { "name": "tpetrovic", "keyId": "a1b2c3d4-..." }
]
```

The profile certificate form shows `name` to the user and stores the selected `keyId`. Public key lookup uses the key id path:

```http
GET https://localhost:8443/api/{keyId}/public-key
```

The backend registration payload is:

```http
POST /api/keys/register
```

```json
{
  "keyId": "a1b2c3d4-...",
  "publicKey": "-----BEGIN PUBLIC KEY-----..."
}
```
