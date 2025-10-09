/// <reference types="cypress"/>
import { faker } from "@faker-js/faker";
faker.locale = 'pt_BR';

function gerarCPFValido() {
    function calcularDigito(cpf, posicao) {
        let soma = 0;
        let peso = posicao + 1;
        
        for (let i = 0; i < posicao; i++) {
            soma += parseInt(cpf[i]) * peso--;
        }
        
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
    
    // Gera 9 dígitos aleatórios
    let cpf = '';
    for (let i = 0; i < 9; i++) {
        cpf += Math.floor(Math.random() * 10);
    }
    
    // Calcula primeiro dígito verificador
    const digito1 = calcularDigito(cpf, 9);
    cpf += digito1;
    
    // Calcula segundo dígito verificador
    const digito2 = calcularDigito(cpf, 10);
    cpf += digito2;
    
    return cpf;
}

describe('Usuário login e listar', () => {
    let users;
    let senha;
    beforeEach(() => {
        cy.visit('/');
        users = ["usuario", "motorista", "mecanico", "chefe", "secretario", "admin"];
        senha = "ABCDabcd1234";
    })

    it('Deve realizar login com sucesso com os tipos de usuários', () => {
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

    it('Deve validar campos obrigatórios do login', () => {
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

    it('Deve cadastrar um usuários com sucesso, confirmando resposta de rede retornada na operação', () => {
        cy.login(users[5], senha);
        cy.getByData('botao-page-usuarios').click();
        cy.getByData('novoUsuarioButton').click();
        cy.location('pathname').should('eq', '/usuarios/cadastrar');
        cy.intercept('POST', '/usuarios/cadastrar').as('cadastroUsuario');
        const nome = 'João da Silva';
        const email = `joao.silva${Math.floor(Math.random() * 1000)}@example.com`;
        const senhaUsuario = 'SenhaSegura123!';
        const credencial = `joao.silva${Math.floor(Math.random() * 1000)}`;
        const cpf = gerarCPFValido();
        cy.getByData('inputNomeUsuario').type(nome);
        cy.getByData('inputCpfUsuario').type(cpf);
        cy.getByData('inputDataNascimentoUsuario').type('1990-05-15');
        cy.getByData('inputTelefoneUsuario').type('(69) 91234-5678');
        cy.getByData('inputEmailUsuario').type(email);
        cy.getByData('inputDataAdmissaoUsuario').type('2020-02-01');
        cy.getByData('inputSenhaUsuario').type(senhaUsuario);
        cy.getByData('inputConfirmarSenha').type(senhaUsuario);
        cy.getByData('inputEnderecoLogradouroUsuario').type('Rua das Flores');
        cy.getByData('inputEnderecoNumeroUsuario').type('123');
        cy.getByData('inputEnderecoBairroUsuario').type('Centro');
        cy.getByData('inputEnderecoCepUsuario').type('76987000');
        cy.getByData('inputCredencialUsuario').type(credencial);
        cy.getByData('button-cadastrar').click();
        cy.wait('@cadastroUsuario').then((resposta) => {
            expect(resposta.response.statusCode).to.eq(200);
        });
        cy.get('[class="Toastify"]').should('be.visible');
        cy.get('[class="Toastify"]').contains('div', 'Usuário cadastrado com sucesso');
    });

    it('Deve atualizar um usuários com sucesso, confirmando resposta de rede retornada na operação', () => {
        cy.login(users[5], senha);
        cy.getByData('botao-page-usuarios').click();
        cy.get('table tbody tr').getByData('link-informacoes').first().click();
        cy.getByData('botaoEditarUsuario').click();
        cy.intercept('PATCH', '**/usuarios/*').as('atualizacaoUsuario');
        cy.location('pathname').should('include', '/usuarios/');
        cy.location('pathname').should('include', '/editar');
        const novoNome = 'João da Silva Atualizado';
        cy.getByData('nomeUsuario').clear().type(novoNome);
        cy.getByData('buttonEditar').click();
        cy.wait('@atualizacaoUsuario').then((resposta) => {
            expect(resposta.response.statusCode).to.eq(200);
        });
        cy.location('pathname').should('include', '/usuarios/');
        cy.location('pathname').should('include', '/informacoes');
        cy.get('[class="Toastify"]').should('be.visible');
        cy.get('[class="Toastify"]').contains('div', 'Usuário atualizado com sucesso');
    });
});