/// <reference types="cypress"/>

describe('Usuário login e listar', () => {
    let users;
    beforeEach(() => {
        cy.visit('/');
        users = ["usuario", "motorista", "mecanico", "chefe", "secretario", "admin"];
    })

    it('Deve realizar login com sucesso com os tipos de usuários', () => {
        for(const user of users) {
            cy.getByData('credencialLogin').type(user);
            cy.getByData('senhaLogin').type('ABCDabcd1234');
            cy.intercept('POST', '/**').as('login');
            cy.getByData('button-cadastrar').click();
            cy.get('@login').its('response.statusCode').should('eq', 200);
            cy.location('pathname').should('eq', '/inicio');
            cy.getByData('side-bar-header-perfil').click();
            cy.get('[role="menuitem"]').contains('Sair').click();
        }
    });

    it('Deve validar campos obrigatórios do login', () => {
        it('Deve ')

    });

    it('Deve listar usuários com sucesso, confirmando paginação e dados comparando com a API', () => {

    });
});