# Modo quiosque no Windows (bloqueio real)

Um site não consegue bloquear Win+D, Alt+Tab, Alt+F4 nem Ctrl+Alt+Del. Quem faz isso é o próprio Windows.

## Opção recomendada: Acesso Atribuído (Windows 10/11 Pro, Enterprise ou Education)
1. Crie um usuário local só para o quiosque (ex.: `jarvis`).
2. Configurações → Contas → Outros usuários → **Configurar um quiosque**.
3. Escolha **Microsoft Edge** → "Como um site ou app digital em tela cheia".
4. Endereço: o link do seu JARVIS no Netlify.
5. Faça login com o usuário `jarvis`: o Windows abre só o JARVIS em tela cheia, sem área de trabalho, barra de tarefas nem troca de apps.

**Recuperação administrativa:** Ctrl+Alt+Del → trocar usuário → entre com a sua conta de administrador. Para desfazer: Configurações → Contas → quiosque → **Remover quiosque**.

## Avançado
- **Shell Launcher** (Enterprise/Education): substitui o Explorer por um app desktop.
- **Políticas (gpedit.msc)**: desativar Gerenciador de Tarefas, atalhos da tecla Windows (`NoWinKeys`) etc.
Teste sempre com uma conta de administrador separada antes de aplicar.
