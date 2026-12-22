# Widget do Nós dois no iPhone

O widget usa o Scriptable, gratuito na App Store. Cada pessoa conecta a própria conta no próprio iPhone; a senha é enviada ao app pela conexão HTTPS e só o token fica salvo no Keychain do aparelho.

## Instalar nos dois iPhones

1. Instale o [Scriptable](https://apps.apple.com/br/app/scriptable/id1405459188) nos dois aparelhos.
2. Envie `scriptable/couples-game-widget.js` por AirDrop para cada iPhone e salve em `iCloud Drive/Scriptable`. Sem iCloud Drive, crie um script vazio no Scriptable, cole o conteúdo desse arquivo e salve como `Nós dois`.
3. Abra `Nós dois` no Scriptable e execute uma vez. Informe seu e-mail e sua senha. A senha só é usada no login; o token fica no Keychain do aparelho.
4. Na Tela de Início, mantenha pressionado o fundo, toque em **Adicionar Widget**, escolha **Scriptable**, selecione o tamanho médio e o script `Nós dois`.

O widget mostra o placar semanal, o total de metas concluídas e até duas metas em aberto com tarefas atribuídas à conta conectada. A fração conta apenas essas tarefas. Para atualizar, substitua o conteúdo do script existente e execute uma vez no Scriptable. Os avatares já vêm no arquivo.

O script consulta a aparência do iPhone ao executar. No modo escuro, a fogueira aparece à direita do placar. A cena é estática no widget e animada no site. O iOS controla os horários de atualização e pode demorar para refletir uma alteração. Se a sessão expirar, execute o script no Scriptable para conectar de novo. Se o endereço público do app mudar, atualize `BASE_URL` no início do arquivo antes de importar a versão nova.

## Atualizar o ícone do atalho web

Depois que o site com a nova versão for publicado, remova o atalho antigo do iPhone. No Safari, abra o site, toque em **Compartilhar** → **Adicionar à Tela de Início**, ative **Abrir como App Web** e adicione novamente. O iOS guarda o ícone ao criar o atalho, então é preciso adicioná-lo outra vez para receber o novo coração pixel art.
