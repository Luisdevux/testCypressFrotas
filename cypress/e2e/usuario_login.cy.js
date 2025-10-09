/// <reference types="cypress"/>

describe('Usuário login e listar', () => {
    let users;
    let senha;
    beforeEach(() => {
        cy.visit('/');
        users = ["usuario", "motorista", "mecanico", "chefe", "secretario", "admin"];
        senha = "ABCDabcd1234";
    })

    it.skip('Deve realizar login com sucesso com os tipos de usuários', () => {
        for(const user of users) {
            cy.login(user, senha);
            cy.intercept('POST', '/**').as('login');
            cy.getByData('button-cadastrar').click();
            cy.get('@login').its('response.statusCode').should('eq', 200);
            cy.location('pathname').should('eq', '/inicio');
            cy.getByData('side-bar-header-perfil').click();
            cy.get('[role="menuitem"]').contains('Sair').click();
        }
    });

    it.skip('Deve validar campos obrigatórios do login', () => {
        // Login sem campo obrigatório, usuário e senha
        cy.getByData('senhaLogin').type(senha);
        cy.getByData('button-cadastrar').click();
        cy.contains('p', 'Campo obrigatório').should('be.visible');
        cy.location('pathname').should('eq', '/');

        cy.login('admin', `{backspace}`.repeat(senha.length));
        cy.getByData('button-cadastrar').click();
        cy.contains('p', 'Deve ter no mínimo 8 caracteres').should('be.visible');
        cy.location('pathname').should('eq', '/');

        // Aqui valida se retorna erro ao tentar logar com usuário ou senha inválida
        cy.login('adiminu', 'ABCDabcd1234Errada');
        cy.intercept('POST', '/**').as('login');
        cy.getByData('button-cadastrar').click();
        cy.get('@login').its('response.statusCode').should('eq', 401);
        cy.location('pathname').should('eq', '/');
        cy.get('[class="Toastify"]').should('be.visible');
        cy.get('[class="Toastify"]').contains('div', 'Credencial ou senha incorreta!');
    });

    it('Deve listar usuários com sucesso, confirmando paginação e dados comparando com a API', () => {
        cy.login(users[5], senha);
        cy.location('pathname').should('eq', '/inicio');
        cy.intercept('GET', "/usuarios**").as('usuarios');
        cy.getByData('botao-page-usuarios').click();
        cy.location('pathname').should('eq', '/usuarios');
        cy.wait('@usuarios').then((resposta) => {
            expect(resposta.response.statusCode).to.eq(200);
        });

        cy.request({
            method: 'POST', 
            url: 'https://frotas-api.app.fslab.dev/login', 
            body: {
                "credencial": "admin",
                "senha": "ABCDabcd1234"
            }
        }).then((respostaLogin) => {
            expect(respostaLogin.status).to.eq(200);
            const token = respostaLogin.body.data.token;
            
            cy.request({
                method: 'GET',
                url: 'https://frotas-api.app.fslab.dev/usuarios',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                failOnStatusCode: false
            }).then((respostaAPI) => {
                expect(respostaAPI.status).to.eq(200);
                const dadosAPI = respostaAPI.body;
                
                expect(dadosAPI).to.have.property('data');
                expect(dadosAPI).to.be.an('object');
                expect(dadosAPI.data).to.be.an('array');
                expect(dadosAPI).to.have.property('resultados');
                expect(dadosAPI).to.have.property('pagina');
                expect(dadosAPI).to.have.property('totalPaginas');
                
                if (dadosAPI.data && dadosAPI.data.length > 0) {
                    const primeiroUsuario = dadosAPI.data[0];
                    cy.get('table tbody tr').first().should('contain', primeiroUsuario.nome);
                    cy.get('table tbody tr').first().should('contain', primeiroUsuario.email);
                }
            });
        });
        cy.intercept('GET', "/usuarios**").as('usuarioFiltro');
        cy.getByData('inputNomeUsuario').type('Maria Teste da Silva');
        cy.getByData('inputCpfUsuario').type('237.013.078-49');
        cy.getByData('inputEmailUsuario').type('maria.silva804@example.com');
        cy.getByData('botao-filtrar').click();
        cy.location('pathname').should('eq', '/usuarios');
        cy.wait('@usuarioFiltro').then((respostaFiltro) => {
            expect(respostaFiltro.response.statusCode).to.eq(200);
        });

        cy.request({
            method: 'POST', 
            url: 'https://frotas-api.app.fslab.dev/login', 
            body: {
                "credencial": "admin",
                "senha": "ABCDabcd1234"
            }
        }).then((respostaLogin) => {
            expect(respostaLogin.status).to.eq(200);
            const token = respostaLogin.body.data.token;

            cy.request({
                method: 'GET',
                url: 'https://frotas-api.app.fslab.dev/usuarios',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                qs: {
                    grupos: 'USUARIO',
                    nome: 'Maria Teste da Silva',
                    cpf: '237.013.078-49',
                    email: 'maria.silva804@example.com',
                    pagina: 1
                },
                failOnStatusCode: false
            }).then((respostaFiltroAPI) => {
                expect(respostaFiltroAPI.status).to.eq(200);
                const dadosFiltradosAPI = respostaFiltroAPI.body;

                if (dadosFiltradosAPI.data && dadosFiltradosAPI.data.length > 0) {
                    const maria = dadosFiltradosAPI.data[0];
                    
                    expect(maria.nome).to.include('Maria');
                    expect(maria.email).to.include('maria.silva804@example.com');
                    
                    cy.get('table tbody tr').should('have.length', dadosFiltradosAPI.data.length);
                    cy.get('table tbody tr').first().should('contain', maria.nome);
                    cy.get('table tbody tr').first().should('contain', maria.cpf);
                    cy.get('table tbody tr').first().should('contain', maria.email);
                    cy.get('table tbody tr').first().should('contain', maria.status);
                }
            });
        });
    });
});