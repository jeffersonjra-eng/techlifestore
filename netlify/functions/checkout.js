const https = require('https');
const { calcularPedido, registrarUsoCupom, resumoDescontos } = require('../lib/ofertas');
const { salvarPedido, atualizarPorReferencia, enderecoDe } = require('../lib/pedidos');

async function getPayPalToken(clientId, secret) {
  const credentials = Buffer.from(`${clientId}:${secret}`).toString('base64');
  const postData = 'grant_type=client_credentials';
  const options = {
    hostname: 'api-m.paypal.com',
    path: '/v1/oauth2/token',
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(postData)
    }
  };
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.access_token) resolve(parsed.access_token);
          else reject(new Error('Token error: ' + data));
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

exports.handler = async function(event, context) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };

  try {
    const body = JSON.parse(event.body);
    const sender = body.sender;
    if (!sender) throw new Error('Dados do comprador ausentes');

    // Preco, cupom, combo e brinde: calculados no servidor a partir do banco.
    // (O desconto do Pix nao vale no PayPal.)
    const calc = await calcularPedido({ items: body.items, cupom: body.cupom, forma: 'paypal', frete: body.frete });
    if (calc.estoque_problemas && calc.estoque_problemas.length) throw new Error(calc.estoque_problemas.map(function (x) { return x.mensagem; }).join(' '));
    if (body.cupom && calc.cupom && !calc.cupom.valido) throw new Error(calc.cupom.erro || 'Cupom invalido');
    const items = calc.linhas.map(function(l) {
      const it = { id: l.id, nome: l.nome, preco: l.preco, qtd: l.qtd };
      if (l.voltagem) it.voltagem = l.voltagem;
      if (l.variacao) { it.variacao = l.variacao; it.unidades = l.unidades; }
      if (l.tipo !== 'normal') it.tipo = l.tipo;
      return it;
    });
    const frete = { preco: calc.frete };
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const secret = process.env.PAYPAL_SECRET;
    const itensPagos = items.filter(function(i) { return Number(i.preco) > 0; });
    const itemTotal = itensPagos.reduce((sum, item) => sum + (Number(item.preco) * item.qtd), 0);
    const valorFrete = calc.frete;
    const descontoTotal = Math.round((calc.descontos.combo + calc.descontos.cupom) * 100) / 100;
    const total = calc.total.toFixed(2);
    const observacoes = resumoDescontos(calc) || null;
    const accessToken = await getPayPalToken(clientId, secret);
    // referencia: preferimos a gerada no navegador (mesma do rascunho de carrinho abandonado),
    // assim o pedido vira uma atualizacao da mesma linha em vez de criar duplicado.
    const referencia = String(body.referencia || `pedido_${Date.now()}`);

    const orderPayload = {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: referencia,
        description: 'Compra Tech Life Store',
        amount: {
          currency_code: 'BRL',
          value: total,
          breakdown: {
            item_total: { currency_code: 'BRL', value: itemTotal.toFixed(2) },
            shipping: { currency_code: 'BRL', value: valorFrete.toFixed(2) },
            discount: { currency_code: 'BRL', value: descontoTotal.toFixed(2) }
          }
        },
        items: itensPagos.map(item => ({
          name: (item.nome || '').substring(0, 127),
          quantity: String(item.qtd),
          unit_amount: { currency_code: 'BRL', value: Number(item.preco).toFixed(2) }
        })),
        shipping: {
          name: { full_name: sender.nome },
          address: {
            address_line_1: `${sender.rua}, ${sender.numero}`,
            address_line_2: sender.complemento || '',
            admin_area_2: sender.cidade,
            admin_area_1: sender.estado,
            postal_code: sender.cep.replace(/\D/g, ''),
            country_code: 'BR'
          }
        }
      }],
      application_context: {
        brand_name: 'Tech Life Store',
        locale: 'pt-BR',
        landing_page: 'BILLING',
        shipping_preference: 'SET_PROVIDED_ADDRESS',
        user_action: 'PAY_NOW',
        return_url: 'https://techlifestore.com.br/obrigado.html',
        cancel_url: 'https://techlifestore.com.br/carrinho.html'
      }
    };

    const postData = JSON.stringify(orderPayload);
    const options = {
      hostname: 'api-m.paypal.com',
      path: '/v2/checkout/orders',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const result = await new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
          catch(e) { resolve({ status: res.statusCode, body: data }); }
        });
      });
      req.on('error', reject);
      req.write(postData);
      req.end();
    });

    if (result.status === 201) {
      const approveLink = result.body.links.find(l => l.rel === 'approve');

      try {
        await salvarPedido({
          referencia: referencia,
          origem: 'paypal',
          status: 'aguardando_pagamento',
          cliente_nome: sender.nome, cliente_email: sender.email,
          cliente_telefone: sender.telefone, cliente_cpf: sender.cpf,
          endereco: enderecoDe(sender), itens: items,
          subtotal: itemTotal, frete: valorFrete, frete_servico_id: (body.frete && body.frete.id) || null, frete_nome: (body.frete && body.frete.nome) || null,
          total: Number(total), gateway_id: result.body.id, observacoes: observacoes
        });
        if (calc.cupom && calc.cupom.valido) await registrarUsoCupom(calc.cupom.codigo);
      } catch (e) { /* nao bloqueia o checkout se o registro de vendas falhar */ }

      return { statusCode: 200, headers, body: JSON.stringify({ url: approveLink.href, id: result.body.id }) };
    } else {
      throw new Error(JSON.stringify(result.body));
    }

  } catch (err) {
    try {
      const refSegura = JSON.parse(event.body || '{}').referencia;
      if (refSegura) await atualizarPorReferencia(refSegura, { status: 'falhou', observacoes: String(err.message || '').substring(0, 500) });
    } catch (e2) {}
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
