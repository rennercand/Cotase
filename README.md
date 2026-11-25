# Cotase

Rede de fornecimento B2B independente da CandTech. Monorepositório privado com dois módulos independentes: robô Python e site estático.

## Teste local
```bash
cd cotacao-robo
python -m unittest -v
python coletor.py --demo --out data/demo.json
cd ../cotacao-web
python -m http.server 8000
```
Abra http://localhost:8000. A amostra do site é fictícia.

Leia [CONTEXTO_CODEX.md](CONTEXTO_CODEX.md), [FONTES.md](cotacao-robo/FONTES.md) e os AGENTS.md. Nenhum deploy ou cron está ativo. Não alterar CandTech.
