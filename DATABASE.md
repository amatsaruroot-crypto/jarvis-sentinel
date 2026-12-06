# Banco de dados — Supabase `jarvis-ultimate` (sa-east-1)

Todas as tabelas têm RLS: `user_id = auth.uid()` **e** `is_unlocked()` (sessão desbloqueada válida no servidor).

| Tabela | Uso |
|---|---|
| profiles | nome, `pin_hash` (bcrypt), estado de bloqueio, expiração, tentativas, atraso |
| settings | preferências do usuário (jsonb) |
| conversations / messages | histórico da IA |
| memories | memória por categoria (curto/longo prazo, projetos, profissional, tarefas, contextual, preferências) |
| projects / tasks | tarefas, subtarefas (`parent_id`), prioridade, categoria, prazo, arquivamento |
| reminders / events | lembretes e agenda |
| notes | notas |
| security_events | ocorrências da Sentinela (+ caminho da foto/vídeo no Storage) |
| inspections / corrective_actions / dds_records | módulo SST |
| prompts | prompts próprios |
| audit_logs | auditoria (desbloqueios, falhas, troca de PIN, bloqueios) |
| api_usage | tokens consumidos (controle de custo) |

## Funções (RPC)
- `set_pin(p_new, p_old)` — cria/troca o PIN (bcrypt).
- `unlock_with_pin(p_pin)` — valida, aplica atraso progressivo após 3 erros e registra auditoria.
- `lock_now()`, `lock_status()`, `update_profile(nome, minutos)`.
- `log_security_event(...)` — permite registrar intrusões **mesmo bloqueado**.

## Storage
Bucket privado `evidence`: upload permitido na própria pasta (mesmo bloqueado); leitura e exclusão só desbloqueado.
