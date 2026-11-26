# Cotase — Web

Site estático, sem dependências e sem backend, para verificar a experiência de consulta. Execute:

```bash
python -m http.server 8000
```
Abra http://localhost:8000. A amostra incluída é fictícia e está identificada na interface. Pesquise por produto, filtre praça/unidade, veja a última referência por série e seu histórico. Para usar dados reais, gere o snapshot no módulo cotacao-robo e copie o JSON para data/quotes.json.

Pode hospedar como site estático no Vercel (framework Other, Root Directory cotacao-web), sem deploy configurado. Em produção, publicar o snapshot por pipeline autenticado, preferencialmente em storage/API; não gravar dados sensíveis no JSON público. Não há anúncios pagos, cadastros, cron, autenticação ou banco ativo neste MVP. Ver AGENTS.md e FONTES.md.

## Comparador
Abra /index.html. Ofertas de demonstração separadas das referências; cálculo em compare.mjs. Rode `node --test tests/*.test.mjs`. Não possui integração real de fornecedores, carrinho multi-item ou API ainda. Ver ../docs/PRODUTO.md.

## UX prioritária — fluxo único
Uma única busca pública por produto e cidade de entrega. Clicar em qualquer anúncio abre os detalhes e uma comparação na mesma página; quantidade começa preenchida, alternativas equivalentes atendendo a cidade são sugeridas automaticamente pelo custo total e o usuário pode escolher outra. Não criar páginas, abas ou dashboards públicos separados para comparar. A localização inicial é uma cidade sugerida/editável, não GPS obrigatório. Histórico é secundário e recolhido. Referências de mercado podem levar a ofertas equivalentes verificadas, mas não são anúncios comerciais e não geram promessa de economia. Manter demonstrações explicitamente identificadas e separadas de ofertas reais. O motor de cálculo permanece modular internamente. O comparador antigo redireciona para a busca. Testar clique em Morango, mudança de cidade, quantidade, seleção alternativa e ausência de ofertas.
