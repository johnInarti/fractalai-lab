# Kit de conformidad para recibos de entrega

[English](README.md)

¿Quiere emitir recibos en vez de verificarlos? Empiece por [su primer recibo](PRIMER-RECIBO.md). Para ver uno comprobado en su navegador, abra [la demostración](https://johninarti.github.io/fractalai-lab/).

Comprueba si un verificador de la extensión `delivery-receipt` de x402 llega a los veredictos que espera la especificación. Sirve para un verificador escrito en cualquier lenguaje y no necesita nuestra biblioteca.

```
node conformance.mjs vectors/*.json -- <su comando>
```

Para verlo funcionar con el verificador incluido (Node.js con OpenSSL 3.5 o posterior, sin dependencias):

```
node conformance.mjs vectors/*.json -- node adapters/node-crypto.mjs
```

El código de salida es 0 solo si todos los casos coinciden. `--json` muestra los resultados en JSON.

Node 20 trae un OpenSSL anterior, sin ML-DSA-65: allí el ejecutor funciona, pero el verificador incluido no, y lo avisa.

## Qué contiene

| Archivo | Qué es |
|---|---|
| `vectors/delivery-receipt.vectors.json` | Los 25 casos publicados en x402-foundation/x402#4298, sin cambios. Siete de sus ejemplos negativos son de @Tetsurohhori. |
| `vectors/delivery-receipt.v2.vectors.json` | 36 casos para la versión 2 del contenido (`destination`). **Es una propuesta**: esa versión no forma parte de ninguna especificación aceptada. |
| `vectors/delivery-receipt.v2.frijolito.vectors.json` | Otros 24 casos para la versión 2, escritos por Frijolito (@slyaidevelop) y copiados sin cambios de [su repositorio](https://github.com/slyaidevelop/frijolito-skills/tree/main/x402/version-2-vectors) en `adba971`. Su licencia está en `vectors/LICENSE-frijolito.txt`. El archivo se suma al primero, y el ejecutor los une. |
| `conformance.mjs` | El ejecutor. |
| `adapters/node-crypto.mjs` | Un verificador hecho solo con `node:crypto`. Cubre una época del directorio por caso y no encadena épocas. |
| `first-receipt.mjs` | Emite un recibo de versión 1, sin dependencias. |
| `generate-v2-vectors.mjs` | Reconstruye los casos de la versión 2, byte por byte. Necesita `@noble/curves` y `@noble/post-quantum`. |

## Cómo conectar su verificador

El ejecutor inicia su comando una vez por caso, escribe un objeto JSON en la entrada estándar y lee otro de la salida estándar.

Entrada: `{ "id", "path", "offline", "inputs" }`. `path` es `session` o `archival`. `inputs` tiene los datos descritos en el Apéndice A.7 de la especificación, ya resueltos.

Salida:

```json
{
  "path": "archival",
  "valid": false,
  "longTermEvidence": true,
  "levels": { "integrity": "pass", "authentic": "pass", "trusted": "pass", "settlement": "fail" },
  "reason": { "level": "settlement", "code": "CUALQUIER_TEXTO" }
}
```

`reason` es `null` cuando `valid` es verdadero. Los niveles posteriores al primero que no pasó se pueden omitir. Solo se comparan tres códigos: `KEY_DIRECTORY_DIGEST_MISMATCH`, `DELIVERY_UNCONFIRMED` y, en la versión 2, `PAYLOAD_VERSION`.

Si solo implementa la versión 1, ejecute únicamente `vectors/delivery-receipt.vectors.json`.

## Qué no significa aprobar

- No es una auditoría ni una certificación. Dice que un verificador coincide con estos casos.
- Los casos usan una sola época del directorio. No cubren el encadenamiento, la revocación de claves ni el retroceso a un directorio anterior.
- Las transacciones y las direcciones son de ejemplo. Nada de esto consulta una cadena.
