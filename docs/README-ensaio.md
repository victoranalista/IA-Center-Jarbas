# Centro Nervoso — Manual de Ensaio e Apresentação

Documento operacional para o dia da apresentação. Decore as hotkeys e siga o checklist.

## Hotkeys (decore)

| Tecla         | Ação                                       |
|---------------|--------------------------------------------|
| `→` / `←`     | Próximo / anterior beat dentro do ato      |
| `]` / `[`     | Pula para próximo / anterior ato           |
| `R`           | Reinicia o ato atual                       |
| `Home`        | Volta ao início do ATO 1                   |
| `End`         | Vai para o último beat do ATO 6            |
| `M`           | Alterna entre microfone real e LFO simulado|
| `Shift` + `F` | Liga/desliga painel de performance (FPS)   |
| `Esc`         | Fecha kiosk (use só após o fim)            |

## Checklist do dia

### 24h antes
- [ ] `npm run build` executado sem erros (gera `./out/`)
- [ ] Apresentação inteira rodada 3× seguidas no notebook real, sem reboot
- [ ] Performance estável >55fps verificada com `Shift+F`
- [ ] Cabo HDMI testado no projetor real (resolução 1920×1080)
- [ ] Microfone (lapela XLR→USB recomendado) testado em 3 níveis de volume

### No local, 1h antes
- [ ] Notebook plugado na tomada (não bateria)
- [ ] HDMI conectado ao telão; modo "espelhar" ou "estender" definido
- [ ] Áudio do telão mudo (audio-reactive lê só do mic)
- [ ] Microfone testado, ground-loop verificado
- [ ] Permissão de microfone concedida no perfil Chrome (botão "Iniciar" → permitir)

### 5min antes
- [ ] Fechar todas as outras janelas e notificações
- [ ] Modo "Não perturbar" do Windows ligado
- [ ] Bateria do clicker (se usar) verificada
- [ ] Pendrive de backup conferido (build + PDF fallback)

### Boot da apresentação
1. Duplo-clique em `scripts/start-kiosk.bat`
2. Aguardar Chrome abrir em fullscreen
3. Clicar em "Iniciar apresentação" (concede mic se ainda não foi)
4. ATO 1 começa automaticamente com a primeira tecla `→`

## Plano B — Falhas

| Sintoma                              | Ação                                           |
|--------------------------------------|------------------------------------------------|
| Tela preta após boot                 | `Ctrl+Shift+I` → ver console; F5 reload        |
| Framerate caiu visivelmente          | `Shift+F` para confirmar; degradação automática |
| Microfone começou a captar HVAC      | Tecla `M` → modo LFO                            |
| Chrome travou                        | Alt+F4 + duplo-clique no .bat de novo          |
| Pendrive como último recurso         | Copiar `out/` + abrir `index.html` direto      |
| Nada funciona                        | Abrir `docs/PDF-fallback.pdf` no leitor do SO  |

## Estrutura narrativa (referência)

| Ato | Duração   | Conteúdo                                                         |
|-----|-----------|------------------------------------------------------------------|
| 1   | 1-2 min   | Despertar — rede neural cresce, contadores subindo               |
| 2   | 2-3 min   | Papel da TI — 3 papéis emanam do centro                          |
| 3   | 2-3 min   | Visão IA Center — antes/depois do cérebro inteiro                |
| 4   | 4-5 min   | Caso real Financeiro — BB API + ISSNet SOAP dissolution          |
| 5   | 6-8 min   | Tour 5 setores — RH, Admin, Marketing, Suprimentos, Solar        |
| 6   | 1-2 min   | Fechamento — pulso sincronizado + frase final                    |

Total alvo: **17-22 min**.
