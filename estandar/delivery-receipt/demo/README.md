# Demo: is this the article that was delivered? / ¿Es este el artículo que se entregó?

https://johninarti.github.io/fractalai-lab/en.html · https://johninarti.github.io/fractalai-lab/

**English.** A page that checks a delivery receipt in the browser. Change the text or the receipt and the check fails. It uses the verifier in `../adapters/node-crypto.mjs`, with only its crypto, its version check and its input and output replaced. The company, the purchase and the payment are made up. The page makes no network requests.

**Español.** Una página que comprueba un recibo de entrega en el navegador. Si se cambia el texto o el recibo, la comprobación falla. Usa el verificador de `../adapters/node-crypto.mjs`; solo cambian la criptografía, el control de versión y la entrada y salida. La empresa, la compra y el pago son inventados. La página no hace peticiones de red.

```sh
npm ci && npm run build   # Node.js 24+; writes index.html (es) and en.html
npm test                  # needs Google Chrome on macOS
```

Each build creates new test keys in `obra/`, which is not published. / Cada compilación crea claves de prueba nuevas en `obra/`, que no se publica.
