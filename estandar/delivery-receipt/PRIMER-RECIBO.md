# Emita su primer recibo

[English](FIRST-RECEIPT.md)

Un recibo de entrega dice, firmado por el vendedor: este pago se liquidó, y esta es la huella de lo que envié a cambio. El comprador puede comprobarlo años después sin consultarle a usted.

Necesita Node.js 24 o posterior. No hay que instalar nada, ni crear una cuenta, ni hacer un pago real.

## 1. Emita uno y compruébelo

```
node first-receipt.mjs salida
node adapters/node-crypto.mjs < salida/run.json
```

El segundo comando muestra el veredicto. Busque `"valid":true` y `"longTermEvidence":true`.

Ahora rómpalo. Abra `salida/run.json`, cambie un carácter dentro de `responseBody` y compruébelo otra vez: falla en `delivery`.

## 2. Use un pago suyo

Guárdelo como `payment.json` y ejecute `node first-receipt.mjs mi-tienda payment.json`, con una carpeta de salida nueva:

```json
{
  "resourceUrl": "https://api.su-tienda.com/datos",
  "method": "GET",
  "contentType": "application/json",
  "body": "el cuerpo exacto de la respuesta que envió",
  "logIndex": null,
  "requirements": { "los": "requisitos de pago que aceptó el comprador" },
  "settle": { "la": "respuesta de liquidación de su facilitador" }
}
```

## 3. Llévelo a su servidor

| Cuándo | Qué |
|---|---|
| Una vez | Publique `x402-receipt-keys.json` en `/.well-known/x402-receipt-keys`. |
| Después de cada pago, con el cuerpo completo | Arme y firme el recibo. Sin una liquidación correcta no hay recibo. |
| Antes de enviar la respuesta | Añada `extensions["delivery-receipt"]` a `PAYMENT-RESPONSE`, como en `payment-response.json`. |
| Desde entonces | Sirva el recibo en su `receiptUrl`, con los bytes exactos de su archivo, y no los cambie nunca. |

El programa es corto para que pueda pasarlo a su lenguaje. Si usa el servidor x402 de TypeScript, la [extensión de referencia](https://github.com/johnInarti/x402/tree/feat/delivery-receipt-extension/typescript/packages/extensions/src/delivery-receipt) hace todo esto. Es una propuesta y todavía no está en npm.

## Antes de usarlo de verdad

- **Proteja las claves.** El programa las deja en archivos que solo su usuario puede leer. En producción guarde el par de gobierno sin conexión, lejos del servidor: decide qué claves son suyas.
- **No edite nunca el directorio publicado.** Cambiar una clave exige una época nueva, encadenada a la anterior (§7 de la [especificación](https://github.com/x402-foundation/x402/pull/3783)). Este programa solo crea la primera.
- **Aquí solo hay cuerpos de texto.** Si el contenido es binario, calcule la huella de los bytes que envía.
- **Sepa qué prueba.** Es la palabra firmada del vendedor sobre lo que envió. No dice que el contenido fuera correcto, ni es un testigo externo.

## Cuéntenos

Si emite uno por un pago en una red pública, [abra un issue](https://github.com/johnInarti/fractalai-lab/issues/new) con el enlace. Lo comprobaremos por los dos caminos y publicaremos el resultado, bueno o malo, solo si usted está de acuerdo.
