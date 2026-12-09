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
| E5 ML-DSA-87 | 1 | 8-dic-2026 | **GO dormido · NO-GO para activar** | Sin semilla, no cambia nada (comprobado byte a byte). Con semilla, la firma es correcta y la verificó una implementación Rust independiente. Falla: nuestro verificador aún no comprueba la firma 87, y un error de configuración podía apagar otra firma existente. Falta un vector de respuesta conocida (KAT). Corrección en curso. |
| Textos de servicio en producción | 1 (hallazgo lateral) | 8-dic-2026 | Corrección en curso | Algunas descripciones decían que la firma la hacía nuestro nodo Rust, cuando la hace `@noble/post-quantum`, y una decía «Dilithium-2» donde la firma es ML-DSA-65. Se corrige el texto. |

Los informes completos de cada ronda se publicarán en esta carpeta cuando la ronda siguiente cierre los hallazgos.
