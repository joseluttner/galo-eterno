# Galo Eterno

Um museu virtual das conquistas do Clube Atlético Mineiro, dos títulos mais antigos até os mais recentes, com os gols das decisões e os nomes de cada campanha.

**Ver no ar:** https://joseluttner.github.io/galo-eterno/

A versão no ar é só de consulta. Login, favoritos e cadastro funcionam rodando o projeto no computador.

![Lista de conquistas com pesquisa e filtros](prints/conquistas.jpg)

## O que tem no site

- Carrossel com os títulos em destaque
- Pesquisa por título ou descrição e filtro por categoria
- Página de detalhes com as partidas, os gols e os nomes da campanha
- Gráficos de conquistas por categoria e por década
- Login, criação de conta e favoritos
- Cadastro, edição e exclusão de conquistas, só pro administrador

| Detalhes | Gráficos |
|---|---|
| ![Detalhes da Libertadores 2013](prints/detalhes.jpg) | ![Gráficos por categoria e por década](prints/graficos.jpg) |

![Tela de cadastro de conquistas](prints/cadastro.jpg)

## Tecnologias

HTML, CSS, JavaScript, Bootstrap, Chart.js e JSON Server.

## Como rodar

Precisa ter o [Node.js](https://nodejs.org) instalado.

```bash
git clone https://github.com/joseluttner/galo-eterno.git
cd galo-eterno
npm install
npm start
```

Depois é só abrir http://localhost:3000.

Contas de teste:

| Usuário | Senha | Acesso |
|---|---|---|
| `admin` | `123` | cadastro e favoritos |
| `user` | `123` | favoritos |

## Autor

José Eduardo Lara Luttner, [@joseluttner](https://github.com/joseluttner)
