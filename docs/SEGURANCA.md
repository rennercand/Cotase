# Segurança e pentest defensivo

Escopo: somente Cotase local ou staging próprio com autorização explícita. Não testar serviços de terceiros nem produção sem escopo formal, backup e janela. Usar contas/dados fictícios, limites de requisição e registrar achados sem segredos.

## Ameaças e controles
- Separar site público, pipeline de coleta e prospecção interna. Não publicar exports/, contatos, credenciais, logs sensíveis ou dados privados.
- Validar entrada e saída; SQL parametrizado; escape HTML; impedir fórmulas em CSV; limites de arquivo e descompressão; MIME, tamanho e timeout; bloquear URLs arbitrárias e redirects externos na coleta (SSRF).
- API futura: autenticação consolidada, cookies Secure/HttpOnly/SameSite, CSRF conforme arquitetura, RBAC e verificação de propriedade em cada recurso; MFA administrativo; rate limit e quotas.
- Neon: roles mínimas, conexão TLS, segredos em variáveis protegidas, ambientes separados, RLS quando aplicável, backups e restauração.
- HTTPS, CSP compatível, frame-ancestors, nosniff, Referrer-Policy, CORS restrito, dependências revisadas, secrets scanning, logs com redaction, auditoria e alertas. Validar cabeçalhos no deploy; não presumir segurança pelo host.
- LGPD: minimização, finalidade, base legal, aviso, retenção, exclusão, supressão e revisão de compartilhamento. CNPJ/contatos podem identificar pessoa física. Não manter dados pessoais desnecessários.
- Anúncios futuros: orçamento atômico, eventos idempotentes, antifraude, limite por usuário, auditoria de créditos, separação do ranking.

## Verificações
1. Revisão de código e configuração: segredos, permissões, dados públicos, arquivos ignorados e build.
2. SAST local (Bandit para Python; Semgrep regras revisadas), auditoria de dependências (pip-audit/npm audit quando houver manifestos), scanner de segredos como Gitleaks. Não enviar segredos a serviços externos.
3. DAST passivo com OWASP ZAP baseline no ambiente próprio; rever alertas e falsos positivos. Não usar scanners agressivos contra fontes de cotação.
4. Testes manuais de autorização com duas contas fictícias: acesso cruzado a objetos, alteração de papel, exportações, endpoints administrativos, sessão expirada. Testar entradas inválidas em campos/arquivos e verificar rejeição ou renderização literal. Validar que dados e erros não expõem credenciais.
5. Testar proteção contra abuso com poucos pedidos controlados e observar limites; pentest ativo posterior somente com escopo autorizado. Retestar correções.

Referências: https://owasp.org/www-project-top-ten/ e https://owasp.org/www-project-application-security-verification-standard/. Checklist de lançamento: nenhuma falha crítica/alta não tratada; riscos médios documentados e responsável definido. Este documento não é certificação nem relatório de pentest executado.
