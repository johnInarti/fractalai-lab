# Pruebas de ataque

## Método

1. **Un atacante que no construyó la pieza.** Cada ronda la hace un revisor distinto del constructor, con herramientas propias (por ejemplo, su propia copia de los esquemas oficiales y de los validadores).
2. **Sabotaje.** Se rompe el código a propósito (una línea a la vez) para comprobar que las pruebas lo detectan. Una suite que sigue en verde después de un sabotaje es un hallazgo.
3. **Suite completa**, no una parte, en varias versiones del entorno.
4. **Veredicto por ronda:** GO o NO-GO, con hallazgos por severidad (crítica, alta, media, baja).
5. **Se corrige y se vuelve a atacar** hasta que una ronda da GO.
6. **Se publica todo**, incluidos los NO-GO.

## Índice de rondas

| Experimento | Ronda | Fecha | Veredicto | Resumen |
|---|---|---|---|---|
| E1 Escáner v1.6.0 | 1 a 9 | nov–dic 2026 | **GO** en la ronda 9 | Publicado el 7-dic-2026. |
| E6 CycloneDX 1.7 | 1 | 8-dic-2026 | **NO-GO** (estrecho) | Se cumple: 1.6 idéntica byte a byte, validez contra el esquema oficial 1.7, entrada que falla cerrada. Falla: el campo nuevo `algorithmFamily` etiquetaba mal algunos casos (Keccak como SHA-3; variantes de ronda 3 de Kyber, Dilithium y SPHINCS+ como ML-KEM, ML-DSA y SLH-DSA; nombres de curva sueltos). Corrección en curso. |
| E6 CycloneDX 1.7 | 2 | 9-dic-2026 | **NO-GO** (estrecho) | Cerrado todo lo de la ronda 1. Nuevo: X25519 de Rust etiquetado como Diffie-Hellman de campo finito; «DSA» deducido de textos que no lo son (ML-DSA, EC-DSA, la ley europea DSA); nombres compuestos y variantes borrador con familia post-cuántica pura. |
| E6 CycloneDX 1.7 | 3 | 9-dic-2026 | **GO** | Cerrado lo de la ronda 2. La 1.6 sigue idéntica byte a byte; 129/129 salidas válidas contra el esquema oficial 1.7.2; 200/200 pruebas en Node 20 y 22. Abierto, bajo: algunos casos inequívocos quedan sin familia (se omite, nunca se afirma algo falso). |
| E5 ML-DSA-87 | 1 | 8-dic-2026 | **GO dormido · NO-GO para activar** | Sin semilla, no cambia nada (comprobado byte a byte). Con semilla, la firma es correcta y la verificó una implementación Rust independiente. Falla: nuestro verificador aún no comprueba la firma 87, y un error de configuración podía apagar otra firma existente. Falta un vector de respuesta conocida (KAT). Corrección en curso. |
| E5 ML-DSA-87 | 2 | 9-dic-2026 | **GO apagado · activar condicionado** | Las correcciones de la ronda 1 aguantan (comprobadas con código propio del atacante; vector de respuesta conocida recalculado en Python y Rust). Nuevo: si se borra la firma 87 de un recibo, el verificador seguía diciendo «válido» aunque se hubiera fijado la llave 87. Corrección en curso: con la llave fijada, la firma pasa a ser obligatoria. |
| E5 ML-DSA-87 | 3 | 9-dic-2026 | **GO** (apagado y para activar con semilla) | Cerrado lo de la ronda 2: con la llave 87 fijada, su firma es obligatoria. Bajos corregidos: una fecha de corte en milisegundos o muy en el futuro no exime a nadie; una llave fijada vacía o mal escrita es error de configuración, no apaga la obligación. Fusionado apagado el 10-dic-2026. |
| Textos de servicio en producción | 1 (hallazgo lateral) | 8-dic-2026 | **Corregido en producción** el 9-dic-2026 (prueba de punta a punta GO) | Algunas descripciones decían que la firma la hacía nuestro nodo Rust, cuando la hace `@noble/post-quantum`, y una decía «Dilithium-2» donde la firma es ML-DSA-65. Texto corregido. |

Los informes completos de cada ronda se publicarán en esta carpeta cuando la ronda siguiente cierre los hallazgos.
