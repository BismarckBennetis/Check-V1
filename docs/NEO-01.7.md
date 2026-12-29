# NEO-01.7 — Financeiro V6 experimental

A V5 passou pela aritmética dos insets, mas a captura real mostrou corte à esquerda. O pseudo-elemento retinha largura e translateX(-50%) da regra original; recuos simétricos de CSSOM não localizavam a pintura. A V6 resolve a largura pelos recuos e remove a translação residual, mantendo raio 10 px e sem mover o header nem seus controles.

O CDP isolou a pintura por diferença entre capturas com e sem o fundo do pseudo-elemento, no mesmo viewport e estado. V5: 50,39% visíveis, centro 80 px CSS à esquerda, corte lateral detectado. V6: 77,73% visíveis, desvio 0,36 px CSS, sem corte lateral na faixa medida. A sonda remove o estilo auxiliar ao terminar.

Barra vertical: trilho mantido em 10 px CSS; cursor visível de 6 para 6,58 px com pintura esmeralda e sem mudar o controle externo. A primeira checagem tratou largura decorativa como geometria funcional; a exceção agora é restrita à pintura interna dessa barra, verificando a largura externa à parte. Barra horizontal: gradiente rosa claro, vermelho vivo e vermelho intenso da esquerda para a direita, com raios e dimensões preservados. Sombras menos densas e luz superior refinada; fundo profundo preservado no relevo local, sem alteração global.

Validação: CSSOM, geometria funcional, texto, rolagem e 15 pares de contraste computado (mínimo amostrado 4,26:1); V5 restaurada. Evidência: test-evidence/NEO-01.7-cdp-fdfd13d52b904378b43906f528b7945d/validacao.json. V1 a V5 conferidas por SHA-256. Comparativo V5/V6 e aceite estético pendentes do operador.
