# Futebol de quarta

App da pelada de quarta: presença, sorteio, jogo ao vivo, notas, churrasco, ranking, mensalistas e caixa.
Cada um abre o convite, entra com o Google ou sem conta, cria o próprio perfil e confirma. Ninguém mexe no perfil do outro; só o organizador e os administradores editam todos.

## Colocar no ar

1. Em https://console.firebase.google.com crie um projeto (o Analytics não é necessário).
2. **Authentication > Sign-in method**: ative **Google** e **Anônimo**.
3. **Authentication > Settings > Authorized domains**: adicione `brunomicheluzzi.github.io`.
4. **Firestore Database > Criar banco de dados**: região `southamerica-east1` (São Paulo), modo de produção.
5. **Firestore > Regras**: apague o que estiver lá, cole o conteúdo de `firestore.rules` e publique.
6. **Configurações do projeto > Seus apps > Web (`</>`)**: registre o app e copie o `firebaseConfig` para `site/config.js`, no lugar de `null`. Esses valores são públicos; quem protege os dados são as regras.
7. No GitHub, **Settings > Pages**: Deploy from a branch, `main`, pasta `/ (root)`.
8. Abra https://brunomicheluzzi.github.io/perfil-dos-mensalistas-e-fotos/ e entre com o Google **antes de divulgar o endereço**: a primeira conta a entrar vira a do organizador.
9. Em **Ajustes > Mandar o convite**, envie o link para o grupo.

## Bom saber

- O link do convite é a chave do grupo: quem tem o link vê nomes, fotos e datas de nascimento depois de entrar. Mande só no grupo da quarta e não o publique aqui.
- Mensalidade, caixa e votos individuais só o organizador e os administradores leem.
- O organizador escolhe os administradores em Elenco. Eles fazem tudo, menos escolher administradores e excluir grupo.

## Testes

- `node testes/fluxo.js`: percorre as telas com banco de mentira (precisa do Playwright).
- `testes/site.js`: organizador, amigo e tentativas proibidas no emulador do Firebase. O comando está no começo do arquivo.
