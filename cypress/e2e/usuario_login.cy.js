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
            cy.getByData('credencialLogin').type(user);
            cy.getByData('senhaLogin').type(senha);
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

        cy.getByData('credencialLogin').type('admin');
        cy.getByData('senhaLogin').type(`{backspace}`.repeat(senha.length));
        cy.getByData('button-cadastrar').click();
        cy.contains('p', 'Deve ter no mínimo 8 caracteres').should('be.visible');
        cy.location('pathname').should('eq', '/');

        // Aqui valida se retorna erro ao tentar logar com usuário ou senha inválida
        cy.getByData('credencialLogin').type('adiminu');
        cy.getByData('senhaLogin').type('ABCDabcd1234Errada');
        cy.intercept('POST', '/**').as('login');
        cy.getByData('button-cadastrar').click();
        cy.get('@login').its('response.statusCode').should('eq', 401);
        cy.location('pathname').should('eq', '/');
        cy.get('[class="Toastify"]').should('be.visible');
        cy.get('[class="Toastify"]').contains('div', 'Credencial ou senha incorreta!');
    });

    it('Deve listar usuários com sucesso, confirmando paginação e dados comparando com a API', () => {
        cy.getByData('credencialLogin').type(users[5]);
        cy.getByData('senhaLogin').type(senha);
        cy.getByData('button-cadastrar').click();
        cy.location('pathname').should('eq', '/inicio');
        cy.intercept('GET', "/usuarios/**").as('usuarios');
        cy.getByData('botao-page-usuarios').click();
        cy.location('pathname').should('eq', '/usuarios');
        cy.get('@usuarios').its('response.statusCode').should('eq', 200);
        cy.intercept('GET', "/usuarios?grupos=USUARIO&nome=Maria+Teste+da+Silva&cpf=23701307849&email=maria.silva804%40example.com&pagina=1").as('usuarioFiltro');
        cy.getByData('inputNomeUsuario').type('Maria Teste da Silva');
        cy.getByData('inputCpfUsuario').type('237.013.078-49');
        cy.getByData('inputEmailUsuario').type('maria.silva804@example.com');
        cy.getByData('botao-filtrar').click();
        cy.location('pathname').should('eq', '/usuarios');
        cy.get('@usuarioFiltro').its('response.statusCode').should('eq', 200);
    });
});