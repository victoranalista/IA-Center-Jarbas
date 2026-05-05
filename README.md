# Centro Nervoso — IA Center

Apresentação cinemática Next.js 16.2 que substitui slides em uma talk corporativa de ~17-22 min sobre o que a TI faz e a visão de transformar a organização em IA Center. Roda local em modo kiosk no notebook plugado no telão. Veja `docs/README-ensaio.md` para o manual de ensaio e do dia.

## Stack

- **Next.js 16.2** (App Router · static export · TypeScript)
- **React 19.2**
- **React Three Fiber 9.6** + **drei 10.7** + postprocessing (WebGL2)
- **GSAP 3.15** (timeline de câmera entre waypoints)
- **Web Audio API** + **Meyda** (audio-reactive RMS + 3 bandas FFT)
- **NumberFlow** (contadores cinemáticos)
- **detect-gpu** (perf tier + degradação elegante)

## Comandos

```powershell
# Desenvolvimento (dev server)
npm run dev

# Build de produção (gera ./out)
npm run build

# Servir build estático em http://localhost:3000
npx serve out -p 3000

# Apresentação (kiosk Chrome — Windows)
.\scripts\start-kiosk.bat
```

## Decisões de arquitetura

Documento completo de planejamento: `../../docs/plans/2026-05-04-001-feat-ia-center-cinematic-presentation-plan.md`.

Pontos-chave:

- **Local-only**: sem deploy, sem hospedagem. `npx serve` em `localhost:3000` + Chrome `--kiosk`.
- **Servir via localhost (não `file://`)**: necessário para `getUserMedia` e Web Audio API.
- **Um único organismo neural persistente** entre os 6 atos — mood (paleta, densidade, displacement, bloom, speed) muda enquanto câmera voa por waypoints. Sustenta a "jornada contínua sem cortes".
- **Estado em URL** `/ato/N#beat-M` permite hotkey-restore robusto.
- **Audio-reactive sutil**: RMS suavizada + 3 bandas FFT, gate -45dB para ignorar HVAC. Fallback LFO se mic indisponível.

## Estrutura

```
src/
  app/                   App Router
    layout.tsx
    page.tsx             Warm-up + start screen + mic permission
    ato/[id]/page.tsx    Router para os 6 atos
  components/
    canvas/              R3F Scene + CameraTimeline + PostFX
    centro-nervoso/      Organism + shaders + moods
    audio/               useAudioReactive + AudioWarmup
    controls/            useKeyboardControl
    perf/                perfTier + AdaptiveDPR
    counters/            NumberFlow wrapper
    failsafe/            WebGL context loss handler
    atos/                Conteúdo dos 6 atos
  lib/                   atos-config + timeline + url-state
public/
  decoders/              Draco + Basis Universal/KTX2
  assets/                modelos, texturas, fontes
  data/                  payload SOAP de exemplo (sintético)
scripts/
  start-kiosk.bat        Launcher do dia
docs/
  README-ensaio.md       Manual operacional
```

## Status

Em desenvolvimento — ver `../../docs/plans/2026-05-04-001-feat-ia-center-cinematic-presentation-plan.md`.
