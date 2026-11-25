# Mapa de execução

```mermaid
flowchart TD
 A[Validar problema com compradores e fornecedores] --> B[Coletar referências e catálogos autorizados]
 B --> C[Normalizar produtos unidades e condições]
 C --> D[Comparar custo efetivo de ofertas reais]
 D --> E[Medir economia e compras concretizadas]
 E --> F{Demanda recorrente comprovada?}
 F -->|Não| A
 F -->|Sim| G[Staging API e Neon com segurança]
 G --> H[Testes funcionais carga falhas e segurança]
 H --> I[Lançar regionalmente]
 I --> J[Alertas demandas SEO e monetização]
```

| Fase | Entrega | Critério de saída |
|---|---|---|
| 0 | Entrevistas e comparação manual | 5 catálogos autorizados; 3 compras facilitadas; registrar problemas reais |
| 1 | Validar CSV real Conab e importação de ofertas | licença, esquema, unidades, datas, fixtures e testes; referências separadas |
| 2 | Comparador por fornecedor | duas ofertas comparáveis reais por produto-piloto; frete e custos confirmados; economia verificada |
| 3 | API, Postgres/Neon, catálogo e tarefas agendadas | ambientes isolados, migrações, backups, idempotência, RBAC; painel interno protegido |
| 4 | Staging e qualidade | testes unitários, integração, E2E, carga, recuperação e segurança; critérios em TESTES.md |
| 5 | Piloto regional | monitorar conversão e precisão; operação manual para casos incompletos |
| 6 | Carrinho otimizado, alertas, SEO, demanda e ads | validar recorrência e disposição para pagar; antifraude e transparência |
| 7 | Expansão industrial e novas regiões | validar novo nicho antes de expandir |

O MVP atual é estático, com robôs locais e comparador demonstrativo. Não há produção ou cobrança ativa. Não construir marketplace completo antes do piloto. A sequência é proposta, não compromisso de prazo. Ver PRODUTO.md, TESTES.md e SEGURANCA.md.
