# Cotase Leads — prospecção interna

MVP Python 3.10+, sem dependências externas. Importa catálogos CSV autorizados e arquivos locais de estabelecimentos da Receita Federal; segmenta negócios ativos por município, UF e CNAE; identifica compradores/fornecedores; deduplica CNPJ; ordena por aderência comercial. Gera CSV e painel HTML privado. Não envia mensagens e não coleta telefones, e-mails, CPFs ou endereços residenciais. Score não mede intenção real de compra.

## Teste
```bash
cd cotase-leads
python -m unittest -v
python leads.py --demo
```
Abra localmente `exports/demo/report.html`. Dados fictícios, nunca prospectar. O arquivo CSV fica na mesma pasta.

## Dados reais
```bash
python leads.py --csv /caminho/empresas.csv
python leads.py --rfb /caminho/Estabelecimentos0.zip /caminho/Estabelecimentos1.zip --municipios /caminho/Municipios.zip
```
Use arquivos oficiais da mesma competência, baixados manualmente (ver FONTES_LEADS.md). Não é necessário descompactar arquivos. O formato posicional Receita é experimental: validar com o leiaute oficial da competência e uma amostra real antes de uso. O CSV normalizado usa UTF-8, delimitador ; e campos cnpj;nome;municipio;uf;cnae;status;fonte;url;tipo (tipo opcional, comprador/fornecedor/ambos). CNAE deve ter 7 dígitos. Informe status ATIVA. Não inclua contatos pessoais. O campo URL é uma página de origem autorizada, não link de contato pessoal. O filtro padrão é SP e cidades configuradas em config.json.

Saídas privadas em exports/real/. Não publique listas de prospecção no site nem as envie ao Git. O arquivo config.json define regiões, categorias, pesos e CNAEs iniciais (validar classificação com CONCLA). A classificação é uma hipótese. Revise as empresas manualmente antes de abordar. Para recusa, registre o CNPJ no arquivo de supressão local e passe --suppression arquivo.txt (um CNPJ por linha). Excluir duplicados pelo CNPJ; não fundir empresas diferentes apenas pelo nome. Exports podem ser regenerados, não são CRM persistente.

## Próximas etapas
Conector de download oficial após validação de licença e leiaute; painel autenticado e CRM em Neon; registro de consentimento quando aplicável, base legal, retenção e recusas; integração com demanda publicada por compradores; coleta de métricas SEO; Google Places somente com uso, atribuição e armazenamento permitidos. Nenhum cron, API paga, envio automático ou deploy foi ativado.
