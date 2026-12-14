# PROT-ECO-01 — Protocolo permanente

- Aplicar o princípio KISS: preferir soluções simples e mudanças mínimas.
- Trabalhar exclusivamente em mobile: 360×800 e 390×844. Criar, executar ou investigar testes desktop somente com autorização expressa.
- Inspecionar apenas arquivos, seletores e trechos pertinentes; evitar análises integrais, agentes paralelos e comandos redundantes.
- Identificar a causa antes de corrigir; reutilizar componentes e estilos homologados.
- Executar somente testes afetados e reaproveitar validações anteriores quando aplicáveis.
- Gerar capturas somente quando necessárias; salvar exportações na pasta Downloads.
- Limitar relatórios a 10 linhas, salvo problemas relevantes.
- Preservar segurança, arquitetura, persistência, funcionalidades e alterações anteriores.
- Não avançar etapas sem autorização.
- Não fazer commit ou push sem autorização.

## Otimização rigorosa de consumo

Contexto informado pelo usuário: plano ChatGPT Plus; consumo semanal de 17% e saldo de 83% no momento desta atualização. Prioridade: concluir TEST-09, TEST-10, TEST-11 e TEST-12, sem iniciá-los sem autorização.

- Consultar somente arquivos diretamente relacionados à tarefa; evitar releituras, auditorias e investigações redundantes.
- Reutilizar códigos, funções, estruturas, componentes e estilos homologados; realizar alterações cirúrgicas, sem reescritas desnecessárias.
- Agrupar operações relacionadas quando tecnicamente seguro.
- Durante a implementação, executar testes específicos. Ao final de cada etapa de homologação, executar a regressão integral do escopo autorizado, reaproveitando resultados aprovados quando não houver alterações relevantes.
- Apresentar relatórios técnicos objetivos e resumidos, sem reproduzir códigos extensos; manter o limite de 10 linhas, salvo problemas relevantes.
- Informar quando uma operação exigir análise extensa e apresentar a justificativa.
- Preservar integralmente segurança, qualidade do código e cobertura dos testes; não sacrificar a confiabilidade do projeto para economizar recursos.
- As restrições de escopo mobile, autorização de novas etapas e autorização de commit ou push permanecem vigentes.


## Preservação de evidências e prevenção de regressões

- Nunca executar Playwright sem definir explicitamente um diretório de saída exclusivo.
- Armazenar relatórios JSON e respectivos artefatos em test-evidence/, utilizando subdiretórios exclusivos por execução.
- Nunca reutilizar diretórios que contenham evidências anteriores.
- Não excluir ou sobrescrever evidências sem autorização expressa.
- Preservar relatórios, capturas, traces e resultados inconclusivos.
- Incluir test-evidence/ nos backups do projeto.
- Após alterações no JavaScript de produção, executar npm.cmd run check antes de avançar.
- Não considerar uma correção homologada enquanto houver regressões nos testes anteriormente aprovados.
- Comunicar imediatamente qualquer perda de evidências ou regressão identificada.
