# Instruções para Codex

> Direção atual (30/11/2026): o pilar central é conectar compradores e fornecedores, com busca, produtos, preços disponíveis e contato. Comparação e frete são secundários. Veja docs/FRONTEND.md na raiz do repositório; essa direção prevalece sobre as prioridades anteriores abaixo.

Projeto independente da CandTech. O MVP é um site estático para provar valor sem dependências. Evoluir para Next.js/TypeScript + PostgreSQL/Neon se necessário. Manter contrato v1 do robô e separação entre referências, ofertas e patrocinados. Implementar SEO por produto/praça, páginas de histórico, cadastro assistido de produtores, ofertas/demandas, contato WhatsApp e posteriormente anúncios CPC com antifraude. Não cobrar compradores e não publicar fontes sem autorização comercial. Ver FONTES.md. Não alterar CandTech.

Priorizar compare.mjs e index.html; ver ../docs/PRODUTO.md. Manter contratos e rótulos de demonstração, excluir custos incompletos do ranking, testar com node --test tests/*.test.mjs. Futuro cálculo no servidor e cesta multi-item. Não misturar cotações de referência com ofertas.

## UX prioritária — fluxo único
Uma única busca pública por produto e cidade de entrega. Clicar em qualquer anúncio abre os detalhes e uma comparação na mesma página; quantidade começa preenchida, alternativas equivalentes atendendo a cidade são sugeridas automaticamente pelo custo total e o usuário pode escolher outra. Não criar páginas, abas ou dashboards públicos separados para comparar. A localização inicial é uma cidade sugerida/editável, não GPS obrigatório. Histórico é secundário e recolhido. Referências de mercado podem levar a ofertas equivalentes verificadas, mas não são anúncios comerciais e não geram promessa de economia. Manter demonstrações explicitamente identificadas e separadas de ofertas reais. O motor de cálculo permanece modular internamente. O comparador antigo redireciona para a busca. Testar clique em Morango, mudança de cidade, quantidade, seleção alternativa e ausência de ofertas.

