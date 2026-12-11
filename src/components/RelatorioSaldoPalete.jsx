import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Printer, X, Truck, Package } from 'lucide-react'

export default function RelatorioSaldoPalete({ vale, onClose }) {
  const [loading, setLoading] = useState(true)
  const [saldoAnterior, setSaldoAnterior] = useState(0)
  const [saldoRestante, setSaldoRestante] = useState(0)
  const [transportadora, setTransportadora] = useState(null)
  const [tipoPalete, setTipoPalete] = useState(null)

  useEffect(() => {
    carregarDados()
  }, [vale])

  async function carregarDados() {
    try {
      setLoading(true)

      // Carregar transportadora
      const { data: transpData } = await supabase
        .from('transportadoras')
        .select('*')
        .eq('id', vale.transportadora_id)
        .single()

      setTransportadora(transpData)

      // Carregar tipo de palete
      const { data: tipoData } = await supabase
        .from('tipos_palete')
        .select('*')
        .eq('id', vale.tipo_palete_id)
        .single()

      setTipoPalete(tipoData)

      // Buscar saldo anterior (antes desta movimentação)
      // Saldo atual - efeito desta movimentação = saldo anterior
      const { data: saldoData } = await supabase
        .from('vale_palete')
        .select('tipo_movimentacao, quantidade')
        .eq('transportadora_id', vale.transportadora_id)
        .eq('tipo_palete_id', vale.tipo_palete_id)
        .neq('status', 'CANCELADO')

      let saldoAtual = 0
      saldoData?.forEach((m) => {
        if (m.tipo_movimentacao === 'RETIRADA') {
          saldoAtual += m.quantidade
        } else {
          saldoAtual -= m.quantidade
        }
      })

      // Saldo restante = saldo atual (inclui esta movimentação)
      const restante = saldoAtual

      // Saldo anterior = restante - efeito da movimentação atual
      let efeitoMovimentacao = vale.quantidade
      if (vale.tipo_movimentacao === 'DEVOLUCAO') {
        efeitoMovimentacao = -vale.quantidade
      }
      const anterior = restante - efeitoMovimentacao

      setSaldoAnterior(anterior > 0 ? anterior : 0)
      setSaldoRestante(restante > 0 ? restante : 0)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handlePrint() {
    const windowPrint = window.open('', '', 'width=800,height=600')

    const transportadoraNome =
      transportadora?.nome_fantasia || transportadora?.razao_social || '-'
    const tipoPaleteNome = tipoPalete?.nome || '-'
    const movimentacao =
      vale.tipo_movimentacao === 'RETIRADA' ? 'Retirada' : 'Devolução'
    const sinal = vale.tipo_movimentacao === 'RETIRADA' ? '+' : '-'
    const dataEmissao = new Date(vale.data_emissao).toLocaleString('pt-BR')

    windowPrint.document.write(`
      <html>
        <head>
          <title>Relatório de Saldo - ${vale.numero}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; padding: 20px; color: #000; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
            .header h1 { font-size: 22px; margin-bottom: 5px; }
            .header p { font-size: 14px; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; }
            .info-item { margin-bottom: 8px; }
            .info-item label { font-weight: bold; font-size: 12px; display: block; }
            .info-item span { font-size: 14px; }
            .section { margin-bottom: 20px; }
            .section h2 { font-size: 16px; border-bottom: 1px solid #000; padding-bottom: 5px; margin-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #000; padding: 8px; text-align: left; font-size: 14px; }
            th { background-color: #f0f0f0; }
            .saldo-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-bottom: 30px; }
            .saldo-box { border: 2px solid #000; padding: 15px; text-align: center; }
            .saldo-box .label { font-size: 12px; font-weight: bold; margin-bottom: 8px; }
            .saldo-box .value { font-size: 28px; font-weight: bold; }
            .saldo-final { background-color: #f0f0f0; }
            .saldo-positivo { color: #b91c1c; }
            .saldo-zerado { color: #15803d; }
            .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 50px; }
            .signature-line { border-top: 1px solid #000; padding-top: 5px; text-align: center; font-size: 12px; }
            .footer { margin-top: 30px; text-align: center; font-size: 12px; border-top: 1px solid #000; padding-top: 10px; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>RELATÓRIO DE SALDO DE PALETES</h1>
            <p>Vale Palete Nº ${vale.numero} - ${new Date(vale.data_emissao).toLocaleDateString('pt-BR')}</p>
          </div>

          <div class="section">
            <h2>Dados da Transportadora</h2>
            <div class="info-grid">
              <div class="info-item">
                <label>Transportadora:</label>
                <span>${transportadoraNome}</span>
              </div>
              <div class="info-item">
                <label>CNPJ:</label>
                <span>${transportadora?.cnpj || '-'}</span>
              </div>
              <div class="info-item">
                <label>Conferente:</label>
                <span>${vale.motorista || '-'}</span>
              </div>
              <div class="info-item">
                <label>Placa:</label>
                <span>${vale.placa || '-'}</span>
              </div>
              <div class="info-item">
                <label>Tipo de Palete:</label>
                <span>${tipoPaleteNome}</span>
              </div>
              <div class="info-item">
                <label>Data:</label>
                <span>${dataEmissao}</span>
              </div>
            </div>
          </div>

          <div class="section">
            <h2>Movimentação Registrada</h2>
            <table>
              <thead>
                <tr>
                  <th>Tipo de Palete</th>
                  <th>Movimentação</th>
                  <th>Quantidade</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>${tipoPaleteNome}</td>
                  <td>${movimentacao}</td>
                  <td>${vale.quantidade}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="section">
            <h2>Saldo</h2>
            <div class="saldo-grid">
              <div class="saldo-box">
                <div class="label">Saldo Anterior</div>
                <div class="value ${saldoAnterior > 0 ? 'saldo-positivo' : 'saldo-zerado'}">${saldoAnterior}</div>
              </div>
              <div class="saldo-box">
                <div class="label">${movimentacao} ${sinal}</div>
                <div class="value">${vale.quantidade}</div>
              </div>
              <div class="saldo-box saldo-final">
                <div class="label">Saldo Restante</div>
                <div class="value ${saldoRestante > 0 ? 'saldo-positivo' : 'saldo-zerado'}">${saldoRestante}</div>
              </div>
            </div>
          </div>

          ${vale.observacoes ? `
          <div class="section">
            <h2>Observações</h2>
            <p style="font-size: 14px; white-space: pre-wrap;">${vale.observacoes}</p>
          </div>
          ` : ''}

          <div class="signatures">
            <div class="signature-line">
              <p>Conferente da Transportadora</p>
              <p style="margin-top: 20px;">${vale.asinatura_conferente_transportadora || '_________________________'}</p>
            </div>
            <div class="signature-line">
              <p>Conferente do CD</p>
              <p style="margin-top: 20px;">${vale.asinatura_conferente_cd || '_________________________'}</p>
            </div>
          </div>

          <div class="footer">
            <p>Documento emitido em ${new Date().toLocaleString('pt-BR')}</p>
          </div>
        </body>
      </html>
    `)

    windowPrint.document.close()
    windowPrint.focus()
    setTimeout(() => {
      windowPrint.print()
      windowPrint.close()
    }, 250)
  }

  const transportadoraNome =
    transportadora?.nome_fantasia || transportadora?.razao_social || '-'
  const tipoPaleteNome = tipoPalete?.nome || '-'
  const movimentacao =
    vale.tipo_movimentacao === 'RETIRADA' ? 'Retirada' : 'Devolução'
  const sinal = vale.tipo_movimentacao === 'RETIRADA' ? '+' : '-'

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-800">
            Relatório de Saldo - {vale.numero}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              <Printer size={18} />
              Imprimir
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Carregando saldo...</div>
        ) : (
          <div className="p-6">
            {/* Cabeçalho */}
            <div className="text-center border-b-2 border-black pb-4 mb-6">
              <h1 className="text-xl font-bold">RELATÓRIO DE SALDO DE PALETES</h1>
              <p className="text-sm mt-1">
                Vale Palete Nº {vale.numero} -{' '}
                {new Date(vale.data_emissao).toLocaleDateString('pt-BR')}
              </p>
            </div>

            {/* Dados da Transportadora */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold border-b border-black pb-2 mb-3">
                Dados da Transportadora
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 block">
                    Transportadora:
                  </label>
                  <span className="text-sm">{transportadoraNome}</span>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block">
                    CNPJ:
                  </label>
                  <span className="text-sm">{transportadora?.cnpj || '-'}</span>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block">
                    Conferente:
                  </label>
                  <span className="text-sm">{vale.motorista || '-'}</span>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block">
                    Placa:
                  </label>
                  <span className="text-sm">{vale.placa || '-'}</span>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block">
                    Tipo de Palete:
                  </label>
                  <span className="text-sm">{tipoPaleteNome}</span>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block">
                    Data:
                  </label>
                  <span className="text-sm">
                    {new Date(vale.data_emissao).toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>
            </div>

            {/* Movimentação Registrada */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold border-b border-black pb-2 mb-3">
                Movimentação Registrada
              </h2>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black px-3 py-2 text-left text-sm">
                      Tipo de Palete
                    </th>
                    <th className="border border-black px-3 py-2 text-left text-sm">
                      Movimentação
                    </th>
                    <th className="border border-black px-3 py-2 text-center text-sm">
                      Quantidade
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-3 py-2 text-sm">
                      {tipoPaleteNome}
                    </td>
                    <td className="border border-black px-3 py-2 text-sm">
                      {movimentacao}
                    </td>
                    <td className="border border-black px-3 py-2 text-center text-sm">
                      {vale.quantidade}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Saldo */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold border-b border-black pb-2 mb-3">
                Saldo
              </h2>
              <div className="grid grid-cols-3 gap-4">
                {/* Saldo Anterior */}
                <div className="border-2 border-black p-4 text-center">
                  <p className="text-xs font-bold mb-2">Saldo Anterior</p>
                  <p
                    className={`text-2xl font-bold ${
                      saldoAnterior > 0 ? 'text-red-600' : 'text-green-600'
                    }`}
                  >
                    {saldoAnterior}
                  </p>
                </div>
                {/* Movimentação */}
                <div className="border-2 border-black p-4 text-center">
                  <p className="text-xs font-bold mb-2">
                    {movimentacao} {sinal}
                  </p>
                  <p className="text-2xl font-bold">{vale.quantidade}</p>
                </div>
                {/* Saldo Restante */}
                <div className="border-2 border-black p-4 text-center bg-gray-100">
                  <p className="text-xs font-bold mb-2">Saldo Restante</p>
                  <p
                    className={`text-2xl font-bold ${
                      saldoRestante > 0 ? 'text-red-600' : 'text-green-600'
                    }`}
                  >
                    {saldoRestante}
                  </p>
                </div>
              </div>
            </div>

            {/* Observações */}
            {vale.observacoes && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold border-b border-black pb-2 mb-3">
                  Observações
                </h2>
                <p className="text-sm whitespace-pre-wrap">{vale.observacoes}</p>
              </div>
            )}

            {/* Assinaturas */}
            <div className="grid grid-cols-2 gap-8 mt-10">
              <div className="text-center">
                <div className="border-t border-black pt-2">
                  <p className="text-xs">Conferente da Transportadora</p>
                  <p className="text-sm mt-4">
                    {vale.asinatura_conferente_transportadora ||
                      '_________________________'}
                  </p>
                </div>
              </div>
              <div className="text-center">
                <div className="border-t border-black pt-2">
                  <p className="text-xs">Conferente do CD</p>
                  <p className="text-sm mt-4">
                    {vale.asinatura_conferente_cd || '_________________________'}
                  </p>
                </div>
              </div>
            </div>

            {/* Rodapé */}
            <div className="text-center text-xs mt-8 pt-4 border-t border-black">
              <p>Documento emitido em {new Date().toLocaleString('pt-BR')}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
