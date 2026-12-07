// Vendored from 21st.dev: louisstudios/sticker-peel (id 47447), by Louis Studios. Used as-is; styled through props.
// Third-party engine code, so the React Compiler lint rules are not applied to this file (see eslint.config.mjs).
"use client"
// Sticker Peel by Louis Studios.
// 330 more hand-made React components at https://studios.lou15.com/?ref=21st-code

import * as React from "react"

/* Sticker Peel, a Louis Studios component.
   A die-cut sticker you can lift by any edge: the lifted part rolls over a soft cylinder fold and
   shows its backing paper, a shadow follows the lift, and letting go either lays it back down or
   tears it off. Five print finishes answer the pointer. One file, React only, drawn on a canvas. */

/** The print finishes the sticker can wear. */
export type StickerFinish = "white" | "sparkle" | "prism" | "ripple" | "halftone"

/** One painted layer of the sticker art. */
export interface StickerLayer {
  /** SVG path data, in the coordinate space of `artViewBox`. */
  d: string
  /** Fill colour of this layer. */
  fill: string
  /** Paint only where earlier layers already painted. Such layers never widen the die cut. */
  atop?: boolean
}

export interface StickerPeelProps {
  /** Controlled finish. Leave it out to let the component keep its own. */
  finish?: StickerFinish
  /** Finish shown first when `finish` is not controlled. */
  defaultFinish?: StickerFinish
  /** Called when a visitor picks a finish with a chip or a number key. */
  onFinishChange?: (finish: StickerFinish) => void
  /** Which finishes get a chip, in order. Number keys follow this order. */
  finishes?: StickerFinish[]
  /** The sticker art as painted layers of SVG path data. Put your own logo here. The white die cut is traced around it for you. */
  art?: StickerLayer[]
  /** The viewBox the art paths were drawn in, as "minX minY width height". */
  artViewBox?: string
  /** Width of the white border around the art, as a fraction of the art size. */
  border?: number
  /** Colour of the sticker paper, seen as the border around the art. */
  paper?: string
  /** Colour of the backing paper on the underside. */
  backing?: string
  /** Colour of the word printed on the backing paper. */
  backingInk?: string
  /** Word repeated across the backing paper. */
  backingText?: string
  /** Controlled placement: true while the sticker is on the surface, false once it is peeled off. */
  stuck?: boolean
  /** Whether the sticker starts on the surface when `stuck` is not controlled. Defaults to true. */
  defaultStuck?: boolean
  /** Called when the sticker comes off (false) or lands again (true). */
  onStuckChange?: (stuck: boolean) => void
  /** Called while the sticker is lifted, with the lifted share from 0 to 1. */
  onPeel?: (amount: number) => void
  /** Called when a pull ends. The argument is true when the sticker came off. */
  onPeelEnd?: (removed: boolean) => void
  /** Whether a far enough pull tears the sticker off. Defaults to true. */
  removable?: boolean
  /** Lifted share, from 0 to 1, at which letting go tears the sticker off. */
  tearAt?: number
  /** Whether a fresh sticker lands by itself after one is peeled off. Ignored when `stuck` is controlled. Defaults to true. */
  restick?: boolean
  /** Pause in milliseconds before the fresh sticker lands. */
  restickDelay?: number
  /** Plays an idle loop that lifts a corner, tries the finishes and peels the sticker, until someone touches it. Defaults to false. */
  demo?: boolean
  /** Shows the title, the hint and the finish chips. Defaults to true. */
  controls?: boolean
  /** Listens for the number keys anywhere on the page, not only while focus is inside. Defaults to false. */
  hotkeys?: boolean
  /** Turns off pulling, the chips and the keys. Defaults to false. */
  disabled?: boolean
  /** Small line above the title. */
  eyebrow?: string
  /** Helper line above the chips. */
  hint?: string
  /** Name read by screen readers for the sticker itself. */
  ariaLabel?: string
  /** Size of the sticker inside its stage, where 1 is the fitted size. */
  scale?: number
  /** Stage colour. */
  background?: string
  /** Colour of the dot grid on the stage. */
  grid?: string
  /** Text colour, also the fill of the active chip. */
  ink?: string
  /** Colour of quiet text: the eyebrow, the hint and the chip numbers. */
  muted?: string
  /** Colour of the chip tray and of the text on the active chip. */
  surface?: string
  /** Font stack for all text, the backing word included. */
  font?: string
  /** Content placed under the sticker, seen as it lifts. Handy for a code or a prize. */
  children?: React.ReactNode
  /** Extra class on the root element. */
  className?: string
  /** Extra styles on the root element. */
  style?: React.CSSProperties
}

const FINISH_NAMES: Record<StickerFinish, string> = {
  white: "White",
  sparkle: "Sparkle",
  prism: "Prism",
  ripple: "Ripple",
  halftone: "Halftone",
}
const ALL_FINISHES: StickerFinish[] = ["white", "sparkle", "prism", "ripple", "halftone"]

/* Default art: the Louis Studios liquid monogram, dipped in two flat colours. */
const MARK =
  "M466.0 847.5C468.2 847.2 470.5 846.7 472.5 845.8C484.4 840.0 495.5 832.8 507.5 827.3C512.6 825.0 518.1 823.6 523.5 822.3C528.1 821.3 532.8 820.6 537.5 820.3C543.5 820.0 549.5 820.2 555.5 820.7C566.2 821.5 576.8 823.3 587.5 824.3C594.5 825.0 601.5 825.6 608.5 825.6C637.2 825.9 665.8 824.9 694.5 825.3C699.9 825.4 705.2 826.3 710.5 827.3C719.2 829.0 727.7 832.0 736.5 833.3C743.4 834.3 750.5 834.3 757.5 834.3C760.5 834.2 763.5 833.6 766.5 833.0C789.2 828.2 811.9 823.2 834.5 818.0C837.1 817.4 839.6 816.5 842.0 815.5C844.9 814.3 847.9 813.1 850.5 811.3C853.8 808.9 857.0 806.2 859.5 803.0C861.2 800.8 862.1 798.1 862.8 795.5C863.3 793.6 863.3 791.5 863.0 789.5C862.8 787.4 862.4 785.3 861.4 783.5C859.9 780.9 858.1 778.5 855.9 776.5C853.4 774.2 850.6 772.2 847.5 770.7C838.0 766.0 827.9 762.8 818.5 758.0C815.2 756.3 812.3 754.0 809.6 751.5C807.9 749.9 806.3 748.1 805.5 745.9C804.3 742.6 803.4 739.0 803.7 735.5C804.7 722.7 807.8 710.2 809.3 697.5C809.9 692.9 809.9 688.2 809.8 683.5C809.8 679.8 809.6 676.1 809.1 672.5C808.5 668.1 807.8 663.8 806.6 659.5C805.7 655.7 804.4 652.1 802.8 648.5C801.3 645.0 799.5 641.7 797.5 638.4C795.6 635.3 793.5 632.2 791.1 629.5C786.9 624.9 782.7 620.3 777.8 616.5C772.1 612.0 765.9 608.1 759.5 604.6C752.8 601.0 745.7 597.9 738.5 595.4C723.0 590.0 707.1 585.9 691.5 580.9C687.4 579.6 683.3 578.3 679.5 576.4C675.6 574.5 671.8 572.1 668.4 569.5C667.0 568.5 666.0 567.0 665.2 565.5C664.3 563.9 663.6 562.3 663.2 560.5C662.9 558.9 662.9 557.2 663.1 555.5C663.3 554.1 663.7 552.7 664.5 551.5C666.2 549.1 668.0 546.6 670.5 545.0C673.5 543.0 677.0 541.7 680.5 540.9C685.1 539.9 689.8 539.6 694.5 539.7C700.2 539.8 705.9 540.4 711.5 541.5C716.6 542.5 721.6 544.0 726.5 545.8C731.0 547.5 735.3 549.6 739.5 552.0C746.0 555.8 751.8 560.7 758.5 564.3C760.0 565.0 761.8 565.0 763.5 564.8C765.2 564.6 767.0 564.0 768.5 563.1C771.1 561.6 773.4 559.6 775.5 557.5C785.4 548.0 795.0 538.2 804.5 528.3C806.5 526.2 808.5 523.9 810.1 521.5C811.0 520.3 811.7 518.9 812.0 517.5C812.4 515.5 812.5 513.5 812.1 511.5C811.7 509.5 810.7 507.7 809.5 506.1C807.4 503.3 805.0 500.8 802.4 498.5C798.0 494.6 793.4 490.9 788.5 487.6C782.4 483.7 776.1 479.9 769.5 477.0C761.1 473.2 752.4 469.9 743.5 467.4C734.3 464.8 724.9 463.0 715.5 461.9C705.2 460.7 694.8 460.3 684.5 460.5C675.5 460.6 666.4 461.5 657.5 463.1C649.4 464.5 641.3 466.6 633.5 469.3C626.6 471.7 619.9 474.8 613.5 478.5C607.5 481.9 602.0 486.1 596.5 490.4C593.8 492.5 591.4 495.0 589.0 497.5C586.2 500.7 583.4 504.0 580.9 507.5C578.9 510.4 577.0 513.4 575.4 516.5C573.8 519.4 572.5 522.4 571.3 525.5C570.3 528.1 569.3 530.8 568.6 533.5C567.6 537.8 566.6 542.1 566.0 546.5C565.5 550.1 565.2 553.8 565.2 557.5C565.1 561.8 565.0 566.2 565.6 570.5C566.5 577.2 567.7 583.9 569.5 590.5C570.4 594.0 571.8 597.3 573.4 600.5C574.9 603.6 576.6 606.6 578.6 609.5C580.7 612.6 583.1 615.7 585.6 618.5C588.1 621.2 590.6 623.9 593.5 626.2C598.7 630.3 604.0 634.2 609.7 637.5C617.1 641.7 624.8 645.5 632.8 648.5C647.8 654.2 663.4 658.2 678.5 663.8C684.0 665.8 689.4 668.3 694.5 671.2C697.1 672.6 699.5 674.4 701.6 676.5C703.2 678.2 704.7 680.3 705.5 682.5C706.2 684.4 706.5 686.5 706.1 688.5C705.5 690.7 704.2 692.8 702.7 694.5C701.0 696.4 698.8 697.8 696.5 698.9C693.7 700.3 690.6 701.3 687.5 702.0C683.9 702.9 680.2 703.6 676.5 703.8C671.3 704.1 666.0 704.2 660.8 703.5C653.2 702.4 645.8 700.5 638.5 698.4C633.7 697.0 629.1 695.1 624.5 693.1C617.7 690.1 611.4 686.0 604.5 683.4C602.3 682.6 599.8 682.6 597.5 682.9C595.9 683.0 594.4 683.7 593.0 684.5C591.0 685.6 589.2 687.1 587.5 688.6C582.0 693.4 576.6 698.4 571.3 703.5C566.4 708.3 561.6 713.3 556.9 718.5C554.7 721.0 552.3 723.5 550.7 726.5C548.4 730.6 547.6 735.3 545.5 739.5C544.9 740.8 543.7 741.8 542.5 742.6C541.3 743.3 539.9 743.6 538.5 743.8C536.5 744.0 534.4 744.3 532.5 743.7C530.0 743.0 527.6 741.8 525.5 740.1C523.6 738.6 522.1 736.6 520.8 734.5C519.5 732.3 518.5 729.9 517.8 727.5C516.6 723.6 515.6 719.6 515.2 715.5C513.9 703.9 512.9 692.2 512.8 680.5C512.0 565.2 512.8 449.8 512.5 334.5C512.5 331.8 512.2 329.1 511.7 326.5C511.3 324.8 510.7 323.0 509.8 321.5C509.0 320.2 507.8 319.0 506.5 318.1C505.0 317.2 503.3 316.5 501.5 316.0C499.5 315.5 497.5 315.3 495.5 315.3C474.2 315.1 452.8 314.9 431.5 315.3C428.8 315.4 426.0 315.7 423.5 316.6C421.4 317.4 419.5 318.8 418.0 320.5C416.7 321.9 416.0 323.8 415.5 325.7C414.8 328.2 414.5 330.9 414.5 333.5C414.2 454.5 415.1 575.5 414.6 696.5C414.5 705.8 414.1 715.2 412.9 724.5C412.3 729.6 411.1 734.7 409.2 739.5C407.6 743.4 405.4 747.2 402.5 750.3C399.4 753.5 395.5 756.0 391.5 758.0C383.1 762.1 374.0 764.5 365.5 768.2C361.4 770.0 357.3 772.1 353.5 774.5C351.5 775.9 349.9 777.7 348.3 779.5C347.2 780.7 346.3 782.1 345.6 783.5C344.7 785.1 343.8 786.7 343.4 788.5C342.8 791.4 342.6 794.5 342.7 797.5C342.8 798.9 343.2 800.2 343.8 801.5C344.9 803.9 346.1 806.4 347.8 808.5C349.7 810.9 352.0 813.0 354.5 814.8C356.8 816.4 359.4 817.5 362.0 818.5C365.4 819.7 368.9 820.8 372.5 821.3C382.4 822.8 392.5 823.2 402.5 824.7C406.6 825.2 410.6 826.2 414.5 827.3C417.4 828.2 420.3 829.2 423.0 830.5C432.6 835.3 441.8 841.0 451.5 845.8C453.7 846.8 456.1 847.5 458.5 847.8C461.0 848.0 463.5 847.9 466.0 847.5Z"
const DEFAULT_ART: StickerLayer[] = [
  { d: MARK, fill: "#17171c" },
  { d: "M300 664C392 610 470 706 566 660S742 560 900 612V900H300Z", fill: "#ff5a36", atop: true },
  { d: "M389 356a75 75 0 1 0 150 0a75 75 0 1 0-150 0Z", fill: "#c8ff2e", atop: true },
]

const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const smooth = (t: number) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
const frac = (v: number) => v - Math.floor(v)

function parseViewBox(v: string): [number, number, number, number] {
  const p = String(v).trim().split(/[\s,]+/).map(Number)
  return p.length === 4 && p.every((n) => isFinite(n)) && p[2] > 0 && p[3] > 0 ? [p[0], p[1], p[2], p[3]] : [0, 0, 100, 100]
}

type Mode = "stuck" | "drag" | "kbd" | "return" | "rip" | "fly" | "gone" | "drop"

interface Opts {
  art: StickerLayer[]
  viewBox: string
  border: number
  paper: string
  backing: string
  backingInk: string
  backingText: string
  font: string
  ink: string
  surface: string
  finish: StickerFinish
  finishes: StickerFinish[]
  removable: boolean
  tearAt: number
  autoRestick: boolean
  restickDelay: number
  demo: boolean
  demoFinishes: boolean
  reduced: boolean
  scale: number
  controls: boolean
  disabled: boolean
}

interface Hooks {
  layout: (cx: number, cy: number, size: number) => void
  status: (kind: "stuck" | "lifted" | "removed", amount: number) => void
  peelEnd: (removed: boolean) => void
  stuckChange: (stuck: boolean) => void
  finish: (id: StickerFinish) => void
}

interface Peel {
  nx: number
  ny: number
  a: number
  R: number
  alpha: number
  smin: number
  smax: number
  frac: number
}

interface Tex {
  px: number
  rim: HTMLCanvasElement
  rot: HTMLCanvasElement
  base: HTMLCanvasElement
  pad: number
  front: HTMLCanvasElement
  back: HTMLCanvasElement
  fx: HTMLCanvasElement
  tmp: HTMLCanvasElement
  ch: HTMLCanvasElement[] | null
  alpha: Uint8Array
  an: number
  edge: Float32Array
  ax: number
  ay: number
  bx: number
  by: number
}

const STEP = 1 / 120
const DEMO_PERIOD = 10

function createEngine(canvas: HTMLCanvasElement, hooks: Hooks, initial: Opts, startStuck: boolean) {
  const ctx = canvas.getContext("2d")
  const lift = document.createElement("canvas")
  const lctx = lift.getContext("2d")
  const low = document.createElement("canvas")
  const wctx = low.getContext("2d")
  if (!ctx || !lctx || !wctx) return null
  const LOW = 4

  let opt = initial
  let finish: StickerFinish = initial.finish
  let W = 0
  let H = 0
  let dpr = 1
  let cx = 0
  let cy = 0
  let S = 0
  let hh = 0
  let D = 1
  let tex: Tex | null = null
  let mode: Mode = startStuck ? "stuck" : "gone"
  const G = { x: 0, y: 0 }
  const P = { x: 0, y: 0 }
  const V = { x: 0, y: 0 }
  const T = { x: 0, y: 0 }
  const off = { x: 0, y: 0 }
  let tilt = 0
  let tiltV = 0
  let press = 0
  let pressV = 0
  let drop = 0
  let dropV = 0
  let dropA = 1
  let goneT = 0
  let ripT = 0
  let ripSpeed = 0
  const ripN = { x: 0.7071, y: 0.7071 }
  const fly = { x: 0, y: 0, vx: 0, vy: 0, phi: 0, wphi: 0, beta: 0, wbeta: 0, ux: 1, uy: 0, t: 0, sg: 1 }
  const pointer = { x: 0, y: 0, over: false }
  const ptr = pointer
  let fxAmt = 0
  let sweep = -1
  let time = 0
  let kbd = 0
  let kbdL = 0
  const kn = { x: 0.7071, y: 0.7071 }
  let lastAmt = -1
  let lastKind = ""
  let hover = false
  let focusIn = false
  let idle = 0
  let demoOn = false
  let demoT = 0
  let demoDown = false
  let demoFirst = true
  let raf = 0
  let last = 0
  let acc = 0
  let visible = true
  let dead = false
  const flecks: { x: number; y: number; s: number; ph: number; kx: number; ky: number; w: number; c: number }[] = []
  {
    let s = 20261125
    const r = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }
    for (let i = 0; i < 190; i++) {
      const big = r()
      flecks.push({ x: r() * 2 - 1, y: r() * 2 - 1, s: 0.008 + big * big * big * 0.036, ph: r() * TAU, kx: r() * 2 - 1, ky: r() * 2 - 1, w: 0.6 + r() * 1.8, c: i % 4 })
    }
  }
  const fleckColors = ["#ffffff", "#fff0a8", "#b8ecff", "#ffc9ec"]

  /* ---------- layout and textures ---------- */

  function layout() {
    const bottom = opt.controls ? 110 : 14
    const sc = clamp(opt.scale, 0.3, 1.6)
    let top = opt.controls ? 30 : 14
    let avail = Math.max(60, H - top - bottom)
    if (opt.controls && (W - Math.min(W * 0.74, avail, 640) * sc) / 2 < 150) {
      /* no room beside the title: start the sticker under it */
      top = clamp(W * 0.034, 12, 26) + 30 + clamp(Math.min(W, H) * 0.05, 21, 30) * 1.2
      avail = Math.max(60, H - top - bottom)
    }
    S = Math.max(40, Math.min(W * 0.74, avail, 640) * sc)
    hh = S / 2
    D = S * 2.2
    cx = W / 2
    cy = top + avail / 2
    hooks.layout(cx, cy, S)
  }

  function support(dx: number, dy: number, t: Tex) {
    let best = -1e9
    let bx = 0
    let by = 0
    const e = t.edge
    for (let i = 0; i < e.length; i += 2) {
      const v = e[i] * dx + e[i + 1] * dy
      if (v > best) {
        best = v
        bx = e[i]
        by = e[i + 1]
      }
    }
    return { x: bx, y: by }
  }

  function build() {
    tex = null
    if (S < 8 || W < 8) return
    const px = Math.min(1500, Math.max(32, Math.round(S * dpr)))
    const k = px / S
    const mk = () => {
      const c = document.createElement("canvas")
      c.width = px
      c.height = px
      return c
    }
    const sil = mk()
    const rim = mk()
    const front = mk()
    const back = mk()
    const fx = mk()
    const tmp = mk()
    const artC = mk()
    const [vx, vy, vw, vh] = parseViewBox(opt.viewBox)
    const vmax = Math.max(vw, vh)
    const b = clamp(opt.border, 0, 0.3) * vmax
    const fit = (S - 8) / (vmax + 2 * b)
    const setArt = (c: CanvasRenderingContext2D) => c.setTransform(k * fit, 0, 0, k * fit, k * (hh - fit * (vx + vw / 2)), k * (hh - fit * (vy + vh / 2)))
    const paths = opt.art.map((l) => {
      try {
        return new Path2D(l.d)
      } catch {
        return new Path2D()
      }
    })
    const sc = sil.getContext("2d")!
    setArt(sc)
    sc.lineJoin = "round"
    sc.lineCap = "round"
    sc.lineWidth = 2 * b
    sc.fillStyle = "#000000" // ls:keep
    sc.strokeStyle = "#000000" // ls:keep
    opt.art.forEach((l, i) => {
      if (l.atop) return
      sc.fill(paths[i])
      if (b > 0) sc.stroke(paths[i])
    })
    const tint = (dst: HTMLCanvasElement, color: string) => {
      const c = dst.getContext("2d")!
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, px, px)
      c.drawImage(sil, 0, 0)
      c.globalCompositeOperation = "source-in"
      c.fillStyle = color
      c.fillRect(0, 0, px, px)
      c.globalCompositeOperation = "source-over"
      return c
    }
    tint(rim, "#d3d3da")
    const fc = tint(front, opt.paper)
    const ac = artC.getContext("2d")!
    setArt(ac)
    opt.art.forEach((l, i) => {
      ac.globalCompositeOperation = l.atop ? "source-atop" : "source-over"
      ac.fillStyle = l.fill
      ac.fill(paths[i])
    })
    fc.drawImage(artC, 0, 0)

    /* backing paper: the word is drawn mirrored so it reads the right way once the flap is folded over */
    const bc = tint(back, opt.backing)
    bc.globalCompositeOperation = "source-atop"
    bc.setTransform(-k, 0, 0, k, k * hh, k * hh)
    bc.rotate(-1.08)
    bc.fillStyle = opt.backingInk
    bc.font = `700 ${Math.max(8, S * 0.046)}px ${opt.font}`
    bc.textBaseline = "middle"
    const word = opt.backingText
    if (word) {
      const ww = bc.measureText(word).width + S * 0.12
      const rowH = S * 0.18
      const rows = Math.ceil((S * 0.9) / rowH)
      const cols = Math.ceil((S * 0.9) / Math.max(8, ww)) + 1
      for (let r = -rows; r <= rows; r++) for (let c = -cols; c <= cols; c++) bc.fillText(word, c * ww + (r & 1 ? ww * 0.5 : 0), r * rowH)
    }
    bc.globalCompositeOperation = "source-over"

    /* low-res alpha for hit tests, and the outline points used to measure how far the peel has got */
    const an = 96
    const small = document.createElement("canvas")
    small.width = an
    small.height = an
    const smc = small.getContext("2d", { willReadFrequently: true })!
    smc.drawImage(sil, 0, 0, an, an)
    let alpha = new Uint8Array(an * an)
    try {
      const data = smc.getImageData(0, 0, an, an).data
      for (let i = 0; i < an * an; i++) alpha[i] = data[i * 4 + 3]
    } catch {
      alpha = new Uint8Array(an * an).fill(255)
    }
    const pts: number[] = []
    for (let y = 0; y < an; y++)
      for (let x = 0; x < an; x++) {
        if (alpha[y * an + x] <= 100) continue
        const open = x === 0 || y === 0 || x === an - 1 || y === an - 1 || alpha[y * an + x - 1] <= 100 || alpha[y * an + x + 1] <= 100 || alpha[(y - 1) * an + x] <= 100 || alpha[(y + 1) * an + x] <= 100
        if (open) pts.push(((x + 0.5) / an) * S - hh, ((y + 0.5) / an) * S - hh)
      }
    if (pts.length < 6) pts.push(-hh, -hh, hh, -hh, hh, hh, -hh, hh)
    /* the sticker's own shadow and its thin paper edge, baked once */
    const pad = Math.ceil(S * 0.14)
    const baseC = document.createElement("canvas")
    baseC.width = Math.round((S + 2 * pad) * k)
    baseC.height = baseC.width
    const gc = baseC.getContext("2d")!
    const u = S / 360
    gc.shadowColor = "rgba(22, 22, 40, 0.2)"
    gc.shadowBlur = 15 * u * k
    gc.shadowOffsetX = 1.5 * u * k
    gc.shadowOffsetY = 7 * u * k
    gc.drawImage(rim, pad * k, (pad + 1.4 * u) * k)
    gc.shadowColor = "rgba(22, 22, 40, 0.24)"
    gc.shadowBlur = 3 * u * k
    gc.shadowOffsetX = 0
    gc.shadowOffsetY = 1.2 * u * k
    gc.drawImage(rim, pad * k, (pad + 1.4 * u) * k)
    const rot = document.createElement("canvas")
    rot.width = Math.ceil(S * 1.4143 * k) + 4
    rot.height = rot.width
    const t: Tex = { px, rim, rot, base: baseC, pad, front, back, fx, tmp, ch: null, alpha, an, edge: new Float32Array(pts), ax: 0, ay: 0, bx: 0, by: 0 }
    const a = support(-0.78, -0.62, t)
    const bb = support(0.74, 0.67, t)
    t.ax = a.x * 0.97
    t.ay = a.y * 0.97
    t.bx = bb.x * 0.97
    t.by = bb.y * 0.97
    tex = t
  }

  function hit(x: number, y: number) {
    if (!tex || mode === "gone" || mode === "fly") return false
    const t = tex
    const test = (lx: number, ly: number) => {
      const ix = Math.floor(((lx + hh) / S) * t.an)
      const iy = Math.floor(((ly + hh) / S) * t.an)
      return ix >= 0 && iy >= 0 && ix < t.an && iy < t.an && t.alpha[iy * t.an + ix] > 60
    }
    return test(x, y) || test(x + 6, y) || test(x - 6, y) || test(x, y + 6) || test(x, y - 6)
  }

  function extent(nx: number, ny: number): [number, number] {
    let lo = 1e9
    let hi = -1e9
    const e = tex!.edge
    for (let i = 0; i < e.length; i += 2) {
      const v = e[i] * nx + e[i + 1] * ny
      if (v < lo) lo = v
      if (v > hi) hi = v
    }
    return [lo, hi]
  }

  /* ---------- the fold: a cylinder of radius R on the line dot(x, n) = a ---------- */

  function solve(): Peel | null {
    if (!tex || mode === "stuck" || mode === "gone" || mode === "drop" || mode === "fly") return null
    let ex = P.x
    let ey = P.y
    if (Math.hypot(ex - G.x, ey - G.y) < 0.35) return null
    const Rmax = S * 0.07
    let nx = 1
    let ny = 0
    let a = 0
    let R = 0
    let alpha = 0
    let smin = 0
    let smax = 1
    for (let it = 0; it < 3; it++) {
      const dx = ex - G.x
      const dy = ey - G.y
      const L = Math.max(0.35, Math.hypot(dx, dy))
      nx = dx / L
      ny = dy / L
      R = Math.min(Rmax, (0.9 * L) / Math.PI)
      alpha = clamp(tilt, 0, 0.7) * Math.min(1, L / (S * 0.3))
      const e = extent(nx, ny)
      smin = e[0]
      smax = e[1]
      const d0 = Math.max(0, G.x * nx + G.y * ny - smin)
      const g = smin + d0 * smooth(L / Math.max(S * 0.08, d0 * 1.1))
      /* the paper wraps the roll through (pi - alpha), then runs straight: alpha is how steeply the hand holds the flap up */
      const ca = Math.cos(alpha)
      const sa = Math.sin(alpha)
      const wrap = R * (Math.PI - alpha)
      a = (g + L + R * sa + (g + wrap) * ca) / (1 + ca)
      const zG = Math.min(D * 0.6, R * (1 + ca) + Math.max(0, a - g - wrap) * sa)
      const sg = D / (D - zG)
      ex = P.x / sg
      ey = P.y / sg
    }
    return { nx, ny, a, R, alpha, smin, smax, frac: clamp((a - smin) / Math.max(1, smax - smin), 0, 1) }
  }

  /* ---------- finishes: the print as it looks under the pointer ---------- */

  function channels(t: Tex) {
    if (t.ch) return t.ch
    const cols = ["#ff0000", "#00ff00", "#0000ff"] // ls:keep
    t.ch = cols.map((col) => {
      const c = document.createElement("canvas")
      c.width = t.px
      c.height = t.px
      const g = c.getContext("2d")!
      g.drawImage(t.front, 0, 0)
      g.globalCompositeOperation = "multiply"
      g.fillStyle = col
      g.fillRect(0, 0, t.px, t.px)
      g.globalCompositeOperation = "destination-in"
      g.drawImage(t.front, 0, 0)
      return c
    })
    return t.ch
  }

  function composeFinish(): HTMLCanvasElement {
    const t = tex!
    const sw = sweep >= 0 && fxAmt < 0.5 ? Math.pow(Math.sin(Math.PI * sweep), 0.7) : 0
    const useSweep = sw > fxAmt
    const amt = useSweep ? sw : fxAmt
    const ptr = useSweep ? { x: (0.27 - 0.3 * smooth(sweep)) * S, y: (-0.2 + 0.4 * smooth(sweep)) * S } : pointer
    const f = finish
    if (f !== "sparkle" && amt < 0.004) return t.front
    const px = t.px
    const k = px / S
    const X = (v: number) => (v + hh) * k
    const fc = t.fx.getContext("2d")!
    const tc = t.tmp.getContext("2d")!
    const qx = X(ptr.x)
    const qy = X(ptr.y)
    const tt = opt.reduced ? 0.2 : time
    fc.setTransform(1, 0, 0, 1, 0, 0)
    fc.globalCompositeOperation = "source-over"
    fc.globalAlpha = 1
    fc.clearRect(0, 0, px, px)
    fc.drawImage(t.front, 0, 0)

    if (f === "white") {
      /* a soft gloss that follows the pointer */
      fc.globalCompositeOperation = "source-atop"
      const g = fc.createRadialGradient(qx, qy, 0, qx, qy, 0.42 * S * k)
      g.addColorStop(0, `rgba(255, 255, 255, ${0.5 * amt})`)
      g.addColorStop(0.35, `rgba(255, 255, 255, ${0.2 * amt})`)
      g.addColorStop(1, "rgba(255, 255, 255, 0)")
      fc.fillStyle = g
      fc.fillRect(0, 0, px, px)
    } else if (f === "prism") {
      /* the three colour plates slide apart near the pointer, which leaves a rainbow fringe on every edge */
      const ch = channels(t)
      let ox = (ptr.x / hh) * 0.009 * S + 0.003 * S
      let oy = (ptr.y / hh) * 0.009 * S + 0.003 * S
      const ol = Math.hypot(ox, oy)
      const om = 0.0105 * S
      if (ol > om) {
        ox *= om / ol
        oy *= om / ol
      }
      tc.setTransform(1, 0, 0, 1, 0, 0)
      tc.globalCompositeOperation = "source-over"
      tc.clearRect(0, 0, px, px)
      tc.globalCompositeOperation = "lighter"
      tc.drawImage(ch[0], ox * k, oy * k)
      tc.drawImage(ch[1], 0, 0)
      tc.drawImage(ch[2], -ox * k, -oy * k)
      tc.globalCompositeOperation = "destination-in"
      const g = tc.createRadialGradient(qx, qy, 0, qx, qy, 0.46 * S * k)
      g.addColorStop(0, `rgba(0, 0, 0, ${amt})`) // ls:keep
      g.addColorStop(0.45, `rgba(0, 0, 0, ${0.75 * amt})`) // ls:keep
      g.addColorStop(1, "rgba(0, 0, 0, 0)") // ls:keep
      tc.fillStyle = g
      tc.fillRect(0, 0, px, px)
      tc.globalCompositeOperation = "source-over"
      fc.drawImage(t.tmp, 0, 0)
    } else if (f === "ripple") {
      /* rings run outward from the pointer: each thin band of the print is nudged along the radius */
      const lam = 0.08 * S
      const w = lam / 8
      const rho = 0.54 * S
      const A = 0.006 * S
      const tph = tt * 1.5
      const env = (r: number) => amt * Math.pow(Math.max(0, 1 - r / rho), 1.4) * Math.min(1, r / (lam * 0.5))
      for (let i = 0; i * w < rho; i++) {
        const r0 = i * w
        const r1 = r0 + w
        const rm = (r0 + r1) / 2
        const disp = A * env(rm) * Math.sin(TAU * (rm / lam - tph))
        if (Math.abs(disp) < 0.04) continue
        const sg = 1 + disp / rm
        fc.save()
        fc.beginPath()
        fc.arc(qx, qy, r1 * k, 0, TAU)
        if (i > 0) {
          const ri = Math.max(0, r0 * k - 0.8)
          fc.moveTo(qx + ri, qy)
          fc.arc(qx, qy, ri, 0, TAU, true)
        }
        fc.clip("evenodd")
        fc.translate(qx, qy)
        fc.scale(sg, sg)
        fc.translate(-qx, -qy)
        fc.drawImage(t.front, 0, 0)
        fc.restore()
      }
      fc.globalCompositeOperation = "source-atop"
      for (let j = 0; j < 9; j++) {
        const rc = lam * (j + frac(tph) + 0.25)
        if (rc > rho) break
        const e1 = env(rc)
        fc.lineWidth = lam * 0.3 * k
        fc.strokeStyle = `rgba(255, 255, 255, ${0.34 * e1})`
        fc.beginPath()
        fc.arc(qx, qy, rc * k, 0, TAU)
        fc.stroke()
        const rt = rc + lam * 0.5
        fc.strokeStyle = `rgba(12, 12, 34, ${0.12 * env(rt)})`
        fc.beginPath()
        fc.arc(qx, qy, rt * k, 0, TAU)
        fc.stroke()
      }
    } else if (f === "halftone") {
      /* near the pointer the print breaks into dots on bare paper; the dots swell back into solid ink at the rim */
      const rho = 0.35 * S * Math.sqrt(amt)
      const g0 = 0.025 * S
      fc.globalCompositeOperation = "source-atop"
      const g = fc.createRadialGradient(qx, qy, 0, qx, qy, rho * k)
      g.addColorStop(0, "rgba(251, 247, 234, 1)")
      g.addColorStop(0.8, "rgba(251, 247, 234, 1)")
      g.addColorStop(1, "rgba(251, 247, 234, 0)")
      fc.fillStyle = g
      fc.fillRect(0, 0, px, px)
      tc.setTransform(1, 0, 0, 1, 0, 0)
      tc.globalCompositeOperation = "source-over"
      tc.clearRect(0, 0, px, px)
      tc.fillStyle = "#000000" // ls:keep
      tc.beginPath()
      const c45 = Math.SQRT1_2
      const ui = Math.round((ptr.x * c45 + ptr.y * c45) / g0)
      const vi = Math.round((-ptr.x * c45 + ptr.y * c45) / g0)
      const span = Math.ceil(rho / g0) + 2
      for (let i = ui - span; i <= ui + span; i++)
        for (let j = vi - span; j <= vi + span; j++) {
          const x = g0 * (i * c45 - j * c45)
          const y = g0 * (i * c45 + j * c45)
          const d = Math.hypot(x - ptr.x, y - ptr.y)
          if (d > rho + g0) continue
          const sm = smooth(d / rho)
          const r = g0 * (0.33 + 0.46 * sm * sm) * k
          tc.moveTo(X(x) + r, X(y))
          tc.arc(X(x), X(y), r, 0, TAU)
        }
      tc.fill()
      tc.globalCompositeOperation = "source-in"
      tc.drawImage(t.front, 0, 0)
      tc.globalCompositeOperation = "source-over"
      fc.globalCompositeOperation = "source-over"
      fc.drawImage(t.tmp, 0, 0)
    } else {
      /* sparkle: a foil sheen that slides with the pointer, and flecks that catch the light as it moves */
      fc.globalCompositeOperation = "source-atop"
      const sh = (ptr.x + ptr.y) * 0.5 * k * (0.4 + 0.6 * amt)
      const g = fc.createLinearGradient(sh, sh, px + sh, px + sh)
      const sa = 0.1 + 0.16 * amt
      g.addColorStop(0.1, "rgba(255, 201, 236, 0)")
      g.addColorStop(0.32, `rgba(255, 201, 236, ${sa})`)
      g.addColorStop(0.46, `rgba(255, 240, 168, ${sa})`)
      g.addColorStop(0.6, `rgba(184, 236, 255, ${sa})`)
      g.addColorStop(0.85, "rgba(184, 236, 255, 0)")
      fc.fillStyle = g
      fc.fillRect(0, 0, px, px)
      for (let i = 0; i < flecks.length; i++) {
        const fl = flecks[i]
        const lx = fl.x * hh
        const ly = fl.y * hh
        const ph = fl.ph + ((ptr.x * fl.kx + ptr.y * fl.ky) / S) * 15 + tt * fl.w
        let bright = Math.max(0, Math.sin(ph))
        bright = bright * bright * bright
        const dd = Math.hypot(lx - ptr.x, ly - ptr.y) / (0.44 * S)
        bright *= 0.34 + 0.66 * amt * Math.exp(-dd * dd)
        if (bright < 0.03) continue
        const r = fl.s * S * (0.45 + 0.75 * bright) * k
        const x = X(lx)
        const y = X(ly)
        fc.globalAlpha = Math.min(1, bright * 1.5)
        fc.fillStyle = fleckColors[fl.c]
        fc.beginPath()
        fc.moveTo(x, y - r)
        fc.quadraticCurveTo(x, y, x + r, y)
        fc.quadraticCurveTo(x, y, x, y + r)
        fc.quadraticCurveTo(x, y, x - r, y)
        fc.quadraticCurveTo(x, y, x, y - r)
        fc.fill()
      }
      fc.globalAlpha = 1
    }
    fc.globalCompositeOperation = "source-over"
    return t.fx
  }

  /* ---------- drawing ---------- */

  function base(c: CanvasRenderingContext2D, sc: number) {
    c.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * cx, dpr * cy)
  }

  function band(c: CanvasRenderingContext2D, nx: number, ny: number, lo: number, hi: number) {
    const big = S * 6
    const mx = -ny
    const my = nx
    c.beginPath()
    c.moveTo(nx * lo - mx * big, ny * lo - my * big)
    c.lineTo(nx * hi - mx * big, ny * hi - my * big)
    c.lineTo(nx * hi + mx * big, ny * hi + my * big)
    c.lineTo(nx * lo + mx * big, ny * lo + my * big)
    c.closePath()
    c.clip()
  }

  function drawLifted(p: Peel, front: HTMLCanvasElement, sc: number) {
    const t = tex!
    const c = lctx!
    const { nx, ny, a, R, alpha } = p
    const sa = Math.sin(alpha)
    const ca = Math.cos(alpha)
    const dMax = a - p.smin + 2
    const sig = (z: number) => D / (D - Math.min(z, D * 0.6))
    const strip = (img: HTMLCanvasElement, d0: number, d1: number, sp0: number, sp1: number, z: number, lo: number, hi: number) => {
      const s0 = a - d0
      const s1 = a - d1
      const kk = (sp1 - sp0) / (s1 - s0)
      const tt = sp0 - kk * s0
      const sg = sig(z)
      c.save()
      c.scale(sg, sg)
      band(c, nx, ny, lo, hi)
      c.transform(1 + (kk - 1) * nx * nx, (kk - 1) * nx * ny, (kk - 1) * nx * ny, 1 + (kk - 1) * ny * ny, nx * tt, ny * tt)
      c.drawImage(img, -hh, -hh, S, S)
      c.restore()
    }
    /* the backing paper, turned once so the fold runs upright; every band of the roll and the flap is then a plain slice of it */
    const k = t.px / S
    const Q = t.rot.width
    const rq = Q / k
    const th = Math.atan2(ny, nx)
    const rc = t.rot.getContext("2d")!
    rc.setTransform(1, 0, 0, 1, 0, 0)
    rc.clearRect(0, 0, Q, Q)
    rc.translate(Q / 2, Q / 2)
    rc.scale(k, k)
    rc.rotate(-th)
    rc.drawImage(t.back, -hh, -hh, S, S)
    /* light on the roll, painted onto the turned paper: dark where it stands on edge, a highlight along the top, a soft shade where the flap leaves it */
    const lit = Math.min(1, R / (S * 0.03))
    const wrap = R * (Math.PI - alpha)
    if (lit > 0.02) {
      const dA0 = (Math.PI / 2) * R
      const dA1 = wrap + 3.4 * R
      const g = rc.createLinearGradient(Q / 2 + (a - dA0) * k, 0, Q / 2 + (a - dA1) * k, 0)
      const at = (d: number) => clamp((d - dA0) / (dA1 - dA0), 0, 1)
      const fl = 0.24 * (1 - ca)
      g.addColorStop(0, `rgba(10, 10, 24, ${0.34 * lit})`)
      g.addColorStop(at(wrap - 0.75 * R), `rgba(10, 10, 24, ${0.12 * lit})`)
      g.addColorStop(at(wrap - 0.2 * R), `rgba(255, 255, 255, ${0.52 * lit * (1 - 0.6 * alpha)})`)
      g.addColorStop(at(wrap + 0.5 * R), `rgba(255, 255, 255, ${0.16 * lit * (1 - 0.6 * alpha)})`)
      g.addColorStop(at(wrap + 1.5 * R), `rgba(10, 10, 24, ${(0.07 + fl) * lit})`)
      g.addColorStop(1, `rgba(10, 10, 24, ${fl * lit})`)
      rc.setTransform(1, 0, 0, 1, 0, 0)
      rc.globalCompositeOperation = "source-atop"
      rc.fillStyle = g
      rc.fillRect(0, 0, Q, Q)
      rc.globalCompositeOperation = "source-over"
    }
    const eps = 0.8
    let sgPrev = -1
    const slice = (d0: number, d1: number, sp0: number, sp1: number, z: number) => {
      const sg = sig(z)
      const ratio = (sp1 - sp0) / (d1 - d0)
      /* each band sits a little nearer the eye than the last, so it overlaps its neighbour by the drift between them */
      const lap = (eps + (sgPrev > 0 ? 1.4 * Math.abs(sp0) * Math.abs(sg - sgPrev) : 0)) / Math.max(0.05, ratio)
      sgPrev = sg
      const sx = Q / 2 + (a - d1) * k
      const sw = (d1 - d0 + lap) * k
      if (sx >= Q || sx + sw <= 0 || d1 <= d0) return
      c.save()
      c.scale(sg, sg)
      c.rotate(th)
      c.translate(sp1, 0)
      c.scale(-1, 1)
      c.drawImage(t.rot, sx, 0, sw, Q, 0, -rq / 2, sp1 - sp0 + lap * ratio, rq)
      c.restore()
    }
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = "source-over"
    c.globalAlpha = 1
    c.clearRect(0, 0, lift.width, lift.height)
    base(c, sc)
    if (R > 0.4) {
      /* rising quarter of the roll, print side out */
      const KF = 4
      for (let j = 0; j < KF; j++) {
        const t0 = ((Math.PI / 2) * j) / KF
        const t1 = ((Math.PI / 2) * (j + 1)) / KF
        if (R * t0 > dMax) break
        const sp0 = a - R * Math.sin(t0)
        const sp1 = a - R * Math.sin(t1)
        strip(front, R * t0, R * t1, sp0, sp1, R * (1 - Math.cos((t0 + t1) / 2)), sp1, sp0 + eps)
      }
      /* the print turns away from the light as it climbs */
      const pe = (a - R) * sig(R)
      const gf = c.createLinearGradient(nx * a, ny * a, nx * pe, ny * pe)
      gf.addColorStop(0, "rgba(10, 10, 24, 0)")
      gf.addColorStop(0.45, `rgba(10, 10, 24, ${0.1 * lit})`)
      gf.addColorStop(1, `rgba(10, 10, 24, ${0.38 * lit})`)
      c.globalCompositeOperation = "source-atop"
      c.fillStyle = gf
      c.fillRect(-S * 6, -S * 6, S * 12, S * 12)
      c.globalCompositeOperation = "source-over"
      /* the lip: the far quarter of the roll, backing side out */
      const KL = 10
      for (let j = 0; j < KL; j++) {
        const t0 = Math.PI / 2 + ((Math.PI / 2 - alpha) * j) / KL
        const t1 = Math.PI / 2 + ((Math.PI / 2 - alpha) * (j + 1)) / KL
        if (R * t0 > dMax) break
        slice(R * t0, R * t1, a - R * Math.sin(t0), a - R * Math.sin(t1), R * (1 - Math.cos((t0 + t1) / 2)))
      }
    }
    /* the flap: flat backing paper, lifted a little more the further it reaches */
    const dA = wrap
    const len = dMax - dA
    const spA = a - R * sa
    const zA = R * (1 + ca)
    if (len > 0) {
      const n = sa < 0.004 ? 1 : clamp(Math.ceil(len / Math.max(2.5, S * 0.009)), 1, 140)
      for (let j = 0; j < n; j++) {
        const e0 = (len * j) / n
        const e1 = (len * (j + 1)) / n
        slice(dA + e0, dA + e1, spA + e0 * ca, spA + e1 * ca, zA + ((e0 + e1) / 2) * sa)
      }
    }
    return zA + Math.max(0, len) * 0.5 * sa
  }

  /* the lifted paper's shadow, blurred at quarter size and scaled back up, then the paper itself */
  function stamp(color: string, blur: number, ox: number, oy: number, alpha: number) {
    if (!ctx || !wctx) return
    const far = low.width + 64
    wctx.setTransform(1, 0, 0, 1, 0, 0)
    wctx.clearRect(0, 0, low.width, low.height)
    wctx.shadowColor = color
    wctx.shadowBlur = (blur * dpr) / LOW
    wctx.shadowOffsetX = (ox * dpr) / LOW + far
    wctx.shadowOffsetY = (oy * dpr) / LOW
    wctx.drawImage(lift, -far, 0, low.width, low.height)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = alpha
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(low, 0, 0, canvas.width, canvas.height)
    ctx.drawImage(lift, 0, 0)
    ctx.globalAlpha = 1
  }

  function drawFly(front: HTMLCanvasElement, sc: number) {
    const t = tex!
    const c = lctx!
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = "source-over"
    c.clearRect(0, 0, lift.width, lift.height)
    base(c, sc)
    c.translate(fly.x, fly.y)
    c.rotate(fly.phi)
    const cb = Math.cos(fly.beta)
    const kk = Math.abs(cb) < 0.02 ? (cb < 0 ? -0.02 : 0.02) : cb
    c.transform(1 + (kk - 1) * fly.ux * fly.ux, (kk - 1) * fly.ux * fly.uy, (kk - 1) * fly.ux * fly.uy, 1 + (kk - 1) * fly.uy * fly.uy, 0, 0)
    c.scale(fly.sg, fly.sg)
    c.drawImage(cb >= 0 ? front : t.back, -hh, -hh, S, S)
    c.globalCompositeOperation = "source-atop"
    c.fillStyle = `rgba(10, 10, 24, ${0.26 * (1 - Math.abs(cb))})`
    c.fillRect(-S, -S, S * 2, S * 2)
    c.globalCompositeOperation = "source-over"
  }

  function report(p: Peel | null) {
    const off2 = mode === "fly" || mode === "gone"
    const amt = off2 ? 1 : p ? p.frac : 0
    const kind = off2 ? "removed" : amt > 0.004 ? "lifted" : "stuck"
    const r = Math.round(amt * 100)
    if (r !== lastAmt || kind !== lastKind) {
      lastAmt = r
      lastKind = kind
      hooks.status(kind, r / 100)
    }
  }

  function render() {
    if (!ctx) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!tex) return
    const t = tex
    const p = solve()
    report(p)
    const u = S / 360
    const sc = 1 + press + 0.16 * drop
    if (mode !== "gone") {
      const front = composeFinish()
      if (mode === "fly") {
        drawFly(front, sc)
        const fade = 1 - smooth((fly.t - 0.58) / 0.4)
        stamp("rgba(22, 22, 40, 0.2)", 26 * u, 10 * u, 30 * u, fade)
      } else {
        const whole = !!p && p.a - 1 >= p.smax
        if (!whole) {
          ctx.save()
          base(ctx, sc)
          if (mode === "drop") ctx.globalAlpha = clamp(dropA, 0, 1)
          if (p) band(ctx, p.nx, p.ny, p.a - 0.6, S * 6)
          if (mode === "drop") {
            /* landing: the shadow starts wide and far, and closes in as the sticker comes down */
            const lf = Math.max(0, drop)
            ctx.shadowColor = "rgba(22, 22, 40, 0.2)"
            ctx.shadowBlur = (15 + 70 * lf) * u * dpr
            ctx.shadowOffsetX = (1.5 + 12 * lf) * u * dpr
            ctx.shadowOffsetY = (7 + 46 * lf) * u * dpr
            ctx.drawImage(t.rim, -hh, -hh + 1.4 * u, S, S)
            ctx.shadowColor = "rgba(0, 0, 0, 0)" // ls:keep
            ctx.shadowBlur = 0
            ctx.shadowOffsetX = 0
            ctx.shadowOffsetY = 0
          } else ctx.drawImage(t.base, -hh - t.pad, -hh - t.pad, S + 2 * t.pad, S + 2 * t.pad)
          ctx.drawImage(front, -hh, -hh, S, S)
          ctx.restore()
        }
        if (p) {
          const z = drawLifted(p, front, sc)
          stamp("rgba(22, 22, 40, 0.3)", 7 * u + z * 0.55, 1.5 * u + z * 0.2, 3 * u + z * 0.46, 1)
        }
      }
    }
    if (demoOn) {
      /* the demo's stand-in pointer */
      ctx.setTransform(dpr, 0, 0, dpr, dpr * cx, dpr * cy)
      const r = demoDown ? 6.5 : 8
      ctx.shadowColor = "rgba(22, 22, 40, 0.28)"
      ctx.shadowBlur = 6 * dpr
      ctx.shadowOffsetY = 2 * dpr
      ctx.beginPath()
      ctx.arc(ptr.x, ptr.y, r, 0, TAU)
      ctx.fillStyle = opt.surface
      ctx.fill()
      ctx.shadowColor = "rgba(0, 0, 0, 0)" // ls:keep
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0
      ctx.lineWidth = 1.8
      ctx.strokeStyle = opt.ink
      ctx.stroke()
    }
  }

  /* ---------- motion ---------- */

  function beginDrag(x: number, y: number) {
    if (!tex || mode === "fly" || mode === "gone" || mode === "rip") return false
    if (mode === "drop") {
      drop = 0
      dropV = 0
      dropA = 1
      mode = "stuck"
    }
    if (mode === "stuck") {
      G.x = x
      G.y = y
      P.x = x
      P.y = y
      V.x = 0
      V.y = 0
      off.x = 0
      off.y = 0
    } else {
      off.x = P.x - x
      off.y = P.y - y
    }
    T.x = x + off.x
    T.y = y + off.y
    mode = "drag"
    kbd = 0
    kick()
    return true
  }

  function moveDrag(x: number, y: number) {
    if (mode !== "drag") return
    let tx = x + off.x - G.x
    let ty = y + off.y - G.y
    const l = Math.hypot(tx, ty)
    const m = S * 2.7
    if (l > m) {
      tx *= m / l
      ty *= m / l
    }
    T.x = G.x + tx
    T.y = G.y + ty
    kick()
  }

  function startRip(p: Peel | null) {
    if (p) {
      ripN.x = p.nx
      ripN.y = p.ny
    } else {
      const l = Math.hypot(G.x, G.y) || 1
      ripN.x = -G.x / l
      ripN.y = -G.y / l
    }
    ripSpeed = Math.max(4.6 * S, V.x * ripN.x + V.y * ripN.y)
    ripT = 0
    T.x = P.x
    T.y = P.y
    mode = "rip"
    if (opt.reduced) startFly(p)
    kick()
  }

  function endDrag(force?: boolean) {
    if (mode !== "drag") return
    const p = solve()
    if (opt.removable && p && (force || p.frac >= clamp(opt.tearAt, 0.05, 1))) startRip(p)
    else {
      mode = "return"
      T.x = G.x
      T.y = G.y
    }
    kick()
  }

  function startFly(p: Peel | null) {
    if (p) {
      const sg = D / (D - Math.min(D * 0.6, 2 * p.R))
      const c0 = (2 * p.a - Math.PI * p.R) * sg
      fly.ux = p.nx
      fly.uy = p.ny
      fly.x = p.nx * c0
      fly.y = p.ny * c0
      fly.sg = sg
    } else {
      fly.ux = ripN.x
      fly.uy = ripN.y
      fly.x = P.x
      fly.y = P.y
      fly.sg = 1.05
    }
    /* let go, the sheet keeps a little of the hand's speed, swings back over the stage and drops */
    const sp = Math.hypot(V.x, V.y) || 1
    const cap = Math.min(sp, 0.8 * S) / sp
    fly.vx = V.x * cap * 0.3 - fly.x * 1.5
    fly.vy = V.y * cap * 0.3 - fly.y * 1.5 - 0.45 * S
    fly.phi = 0
    fly.wphi = (fly.ux * fly.uy >= 0 ? 1 : -1) * 1.5
    fly.beta = Math.PI
    fly.wbeta = 6.2
    fly.t = 0
    mode = "fly"
    tilt = 0
    tiltV = 0
    goneT = 0
    hooks.peelEnd(true)
    hooks.stuckChange(false)
    if (opt.reduced) mode = "gone"
  }

  function startDrop() {
    if (mode !== "gone" && mode !== "fly") return
    mode = "drop"
    drop = opt.reduced ? 0 : 1
    dropV = 0
    dropA = opt.reduced ? 1 : 0
    kbd = 0
    kick()
  }

  function anchorPeel() {
    if (!tex) return
    G.x = tex.ax
    G.y = tex.ay
    P.x = G.x
    P.y = G.y
    T.x = G.x
    T.y = G.y
    V.x = 0
    V.y = 0
  }

  function kbdSet(v: number) {
    if (!tex || mode === "fly" || mode === "rip") return
    if (mode === "gone") {
      if (v <= 0) startDrop()
      return
    }
    if (mode === "drop") {
      drop = 0
      dropV = 0
      dropA = 1
      mode = "stuck"
    }
    kbd = clamp(v, 0, 1)
    if (mode === "stuck") {
      if (kbd <= 0) return
      anchorPeel()
    }
    if (kbd <= 0) {
      mode = "return"
      T.x = G.x
      T.y = G.y
      kick()
      return
    }
    const l = Math.hypot(G.x, G.y) || 1
    const nx = -G.x / l
    const ny = -G.y / l
    const e = extent(nx, ny)
    if (mode !== "kbd") kbdL = Math.max(Math.hypot(P.x - G.x, P.y - G.y), 4)
    mode = "kbd"
    kn.x = nx
    kn.y = ny
    T.x = G.x + nx * kbdL
    T.y = G.y + ny * kbdL
    if (kbd >= 1 && opt.removable) {
      ripN.x = nx
      ripN.y = ny
      ripSpeed = 4.6 * S
      ripT = 0
      mode = "rip"
      if (opt.reduced) startFly(solve())
    }
    kick()
  }

  function nudge(d: number) {
    const cur = mode === "kbd" ? kbd : lastAmt / 100
    kbdSet(Math.round((cur + d) * 20) / 20)
  }

  function remove() {
    if (!tex || mode === "fly" || mode === "gone" || mode === "rip") return
    if (mode === "stuck" || mode === "drop") {
      drop = 0
      dropA = 1
      anchorPeel()
      startRip(null)
    } else startRip(solve())
  }

  function toggle() {
    if (mode === "gone") startDrop()
    else if (opt.removable) remove()
    else kbdSet(mode === "stuck" ? 1 : 0)
  }

  function setStuck(want: boolean) {
    if (want) startDrop()
    else remove()
  }

  function demoScript(t: number, tx: Tex) {
    const k: number[][] = [
      [0, tx.ax - 0.1 * S, tx.ay - 0.08 * S],
      [0.3, tx.ax + 0.02 * S, tx.ay + 0.02 * S],
      [1.3, tx.ax + 0.5 * S, tx.ay + 0.52 * S],
      [1.6, tx.ax + 0.52 * S, tx.ay + 0.55 * S],
      [2.5, 0.16 * S, -0.04 * S],
      [3.35, -0.04 * S, 0.14 * S],
      [4.2, 0.2 * S, 0.17 * S],
      [5.05, 0.14 * S, -0.06 * S],
      [5.9, -0.14 * S, 0.22 * S],
      [6.5, 0.1 * S, 0.1 * S],
      [7.0, 0.26 * S, 0.24 * S],
      [7.2, tx.bx - 0.02 * S, tx.by - 0.02 * S],
      [7.95, tx.bx - 0.92 * S, tx.by - 0.8 * S],
      [9.0, -0.3 * S, -0.5 * S],
      [DEMO_PERIOD, tx.ax - 0.1 * S, tx.ay - 0.08 * S],
    ]
    let i = 0
    while (i < k.length - 2 && t >= k[i + 1][0]) i++
    const e = smooth((t - k[i][0]) / (k[i + 1][0] - k[i][0]))
    const want: StickerFinish = t < 2.5 ? "prism" : t < 4.2 ? "ripple" : t < 5.9 ? "halftone" : t < 7.0 ? "sparkle" : "white"
    return {
      x: k[i][1] + (k[i + 1][1] - k[i][1]) * e,
      y: k[i][2] + (k[i + 1][2] - k[i][2]) * e,
      down: (t >= 0.3 && t < 1.6) || (t >= 7.2 && t < 7.95),
      tear: t >= 7,
      finish: want,
    }
  }

  function stopDemo() {
    if (!demoOn) return
    demoOn = false
    if (demoDown) {
      demoDown = false
      endDrag(false)
    }
    ptr.over = hover
  }

  function demoStep(dt: number) {
    if (!opt.demo || opt.reduced || opt.disabled || !tex) {
      stopDemo()
      return
    }
    if (hover) {
      idle = 0
      stopDemo()
      return
    }
    if (!demoOn) {
      idle += dt
      if (mode !== "stuck" || (!demoFirst && idle < (focusIn ? 8 : 2.6))) return
      demoOn = true
      demoFirst = false
      demoT = 0
    }
    demoT += dt
    if (demoT >= DEMO_PERIOD) demoT -= DEMO_PERIOD
    const s = demoScript(demoT, tex)
    ptr.x = s.x
    ptr.y = s.y
    ptr.over = true
    if (opt.demoFinishes && s.finish !== finish && opt.finishes.indexOf(s.finish) >= 0) {
      finish = s.finish
      hooks.finish(finish)
    }
    if (s.down && !demoDown) {
      if (beginDrag(s.x, s.y)) demoDown = true
    } else if (!s.down && demoDown) {
      demoDown = false
      endDrag(s.tear)
    } else if (demoDown) moveDrag(s.x, s.y)
  }

  function step(dt: number) {
    demoStep(dt)
    const want = ptr.over && mode !== "gone" && mode !== "fly" && !opt.disabled ? 1 : 0
    fxAmt += (want - fxAmt) * (1 - Math.exp(-dt * (want ? 9 : 5)))
    if (Math.abs(want - fxAmt) < 0.002) fxAmt = want
    if (sweep >= 0) {
      sweep += dt / 1.2
      if (sweep >= 1 || want) sweep = -1
    }

    if (mode === "drag" || mode === "kbd" || mode === "rip") {
      if (mode === "kbd" && tex) {
        /* keyboard steps ask for a lifted share: walk the pull until the fold has reached it */
        const p = solve()
        const e = extent(kn.x, kn.y)
        kbdL = clamp(kbdL + (kbd - (p ? p.frac : 0)) * (e[1] - e[0]) * 9 * dt, 2, S * 3.2)
        T.x = G.x + kn.x * kbdL
        T.y = G.y + kn.y * kbdL
      }
      if (mode === "rip") {
        T.x += ripN.x * ripSpeed * dt
        T.y += ripN.y * ripSpeed * dt
        ripT += dt
      }
      if (opt.reduced) {
        P.x = T.x
        P.y = T.y
        V.x = 0
        V.y = 0
      } else {
        V.x += (560 * (T.x - P.x) - 34 * V.x) * dt
        V.y += (560 * (T.y - P.y) - 34 * V.y) * dt
        P.x += V.x * dt
        P.y += V.y * dt
      }
      const dx = P.x - G.x
      const dy = P.y - G.y
      const L = Math.hypot(dx, dy) || 1
      const vn = (V.x * dx + V.y * dy) / L
      const tgt = clamp(0.1 + 0.42 * smooth(L / (1.5 * S)) + (vn / S) * 0.1, 0, 0.66)
      tiltV += (90 * (tgt - tilt) - 13 * tiltV) * dt
      tilt += tiltV * dt
      if (mode === "rip") {
        const p = solve()
        if ((p && p.a >= p.smax + p.R + 2) || ripT > 0.9) startFly(p)
      }
    } else if (mode === "return") {
      const dx = P.x - G.x
      const dy = P.y - G.y
      const L = Math.hypot(dx, dy)
      const k = opt.reduced ? 1400 : 300 * (0.09 + Math.min(1, L / (S * 0.4)))
      const c = 2 * Math.sqrt(k) * 0.95
      V.x += (-k * dx - c * V.x) * dt
      V.y += (-k * dy - c * V.y) * dt
      P.x += V.x * dt
      P.y += V.y * dt
      tiltV += (90 * (0.05 * Math.min(1, L / (0.3 * S)) - tilt) - 13 * tiltV) * dt
      tilt += tiltV * dt
      if (L < 0.7 && Math.hypot(V.x, V.y) < 10) {
        P.x = G.x
        P.y = G.y
        V.x = 0
        V.y = 0
        tilt = 0
        tiltV = 0
        kbd = 0
        mode = "stuck"
        if (!opt.reduced) pressV = -0.26
        hooks.peelEnd(false)
      }
    } else if (mode === "fly") {
      fly.t += dt
      fly.vy += 3.4 * S * dt
      fly.vx *= 1 - 1.5 * dt
      fly.vy *= 1 - 0.9 * dt
      fly.x += (fly.vx + Math.sin(fly.t * 8) * 0.3 * S) * dt
      fly.y += fly.vy * dt
      fly.beta += fly.wbeta * dt
      fly.phi += fly.wphi * dt
      fly.sg += (0.92 - fly.sg) * dt * 1.2
      if (fly.t > 1) {
        mode = "gone"
        goneT = 0
      }
    } else if (mode === "gone") {
      if (opt.autoRestick) {
        goneT += dt
        if (goneT * 1000 >= (demoOn ? 110 : Math.max(0, opt.restickDelay))) startDrop()
      }
    } else if (mode === "drop") {
      dropV += (270 * (0 - drop) - 25 * dropV) * dt
      drop += dropV * dt
      dropA += dt / 0.13
      if (Math.abs(drop) < 0.002 && Math.abs(dropV) < 0.03 && dropA >= 1) {
        drop = 0
        dropV = 0
        dropA = 1
        mode = "stuck"
        hooks.stuckChange(true)
      }
    }
    pressV += (520 * (0 - press) - 24 * pressV) * dt
    press += pressV * dt
    if (Math.abs(press) < 1e-5 && Math.abs(pressV) < 1e-4) {
      press = 0
      pressV = 0
    }
  }

  function busy() {
    if (dead || !visible) return false
    if (opt.demo && !opt.reduced && !opt.disabled && !hover) return true
    if (mode !== "stuck" && mode !== "gone") return true
    if (mode === "gone" && opt.autoRestick) return true
    if (press !== 0 || pressV !== 0) return true
    const want = ptr.over && mode !== "gone" && !opt.disabled ? 1 : 0
    if (fxAmt !== want || sweep >= 0) return true
    if (opt.reduced || mode === "gone") return false
    return finish === "sparkle" || (finish === "ripple" && fxAmt > 0.01)
  }

  function frame(now: number) {
    raf = -1
    if (dead) return
    const dt = clamp((now - last) / 1000, 0, 0.05)
    last = now
    acc += dt
    let n = 0
    while (acc >= STEP && n < 8) {
      step(STEP)
      acc -= STEP
      n++
    }
    if (n === 8) acc = 0
    time += dt
    render()
    raf = busy() ? requestAnimationFrame(frame) : 0
  }

  function kick() {
    if (raf || dead || !visible) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function resize(w: number, h: number) {
    const nd = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
    if (w === W && h === H && nd === dpr && tex) return
    W = w
    H = h
    dpr = nd
    canvas.width = Math.max(1, Math.round(W * dpr))
    canvas.height = Math.max(1, Math.round(H * dpr))
    lift.width = canvas.width
    lift.height = canvas.height
    low.width = Math.max(1, Math.ceil(canvas.width / LOW))
    low.height = Math.max(1, Math.ceil(canvas.height / LOW))
    const old = S
    layout()
    if (old !== S || !tex) {
      if (mode === "drag" || mode === "kbd" || mode === "return" || mode === "rip") {
        mode = "stuck"
        demoDown = false
      }
      build()
    }
    render()
    kick()
  }

  function setOptions(next: Opts, rebuild: boolean) {
    const relayout = next.scale !== opt.scale || next.controls !== opt.controls
    const fin = next.finish !== opt.finish
    opt = next
    if (fin && finish !== next.finish) {
      finish = next.finish
      /* nobody is pointing at the sticker: pass a light over it once so the new finish shows */
      if (!ptr.over && !demoOn && !opt.reduced && mode !== "gone") sweep = 0
    }
    if (opt.finishes.indexOf(finish) < 0) finish = next.finish
    if (relayout && W > 0) {
      const old = S
      layout()
      if (old !== S) rebuild = true
    }
    if (rebuild && W > 0) {
      if (mode === "drag" || mode === "kbd" || mode === "return" || mode === "rip") mode = "stuck"
      build()
    }
    if (opt.disabled && (mode === "drag" || mode === "kbd")) {
      mode = "return"
      T.x = G.x
      T.y = G.y
    }
    render()
    kick()
  }

  return {
    resize,
    setOptions,
    hit,
    beginDrag,
    moveDrag,
    endDrag: () => endDrag(false),
    nudge,
    kbdSet,
    toggle,
    setStuck,
    isOff: () => mode === "gone" || mode === "fly",
    isDragging: () => mode === "drag",
    pointer(x: number, y: number, over: boolean) {
      if (demoOn) return
      ptr.x = x
      ptr.y = y
      ptr.over = over && Math.abs(x) < hh * 1.04 && Math.abs(y) < hh * 1.04
      kick()
    },
    setHover(v: boolean) {
      hover = v
      idle = 0
      if (v) stopDemo()
      else ptr.over = false
      kick()
    },
    setFocus(v: boolean) {
      focusIn = v
      idle = 0
    },
    poke() {
      idle = 0
      stopDemo()
      kick()
    },
    setVisible(v: boolean) {
      visible = v
      if (v) kick()
      else if (raf > 0) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    },
    center: () => ({ x: cx, y: cy, w: W }),
    destroy() {
      dead = true
      if (raf > 0) cancelAnimationFrame(raf)
      raf = 0
      tex = null
      lift.width = 1
      lift.height = 1
      low.width = 1
      low.height = 1
    },
  }
}

type Engine = NonNullable<ReturnType<typeof createEngine>>

const CSS = `
.lssp-root{position:relative;width:100%;height:100%;min-height:360px;overflow:hidden;box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased;line-height:1.2}
.lssp-root *{box-sizing:border-box}
.lssp-canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;z-index:1}
.lssp-under{position:absolute;display:grid;place-items:center;z-index:0}
.lssp-hit{position:absolute;z-index:2;touch-action:none;border-radius:26px;outline:none;cursor:default}
.lssp-hit:focus-visible{outline:2px solid var(--lssp-ink);outline-offset:3px}
.lssp-head{position:absolute;left:var(--lssp-pad);top:var(--lssp-pad);z-index:3;pointer-events:none}
.lssp-eyebrow{font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--lssp-muted)}
.lssp-title{margin-top:7px;font-size:var(--lssp-title);font-weight:650;letter-spacing:-.02em;color:var(--lssp-ink)}
.lssp-title i{font-style:normal;font-weight:500;color:var(--lssp-muted);margin-right:.32em}
.lssp-read{position:absolute;right:var(--lssp-pad);top:calc(var(--lssp-pad) + 20px);z-index:3;pointer-events:none;font-size:11px;letter-spacing:.06em;color:var(--lssp-muted);font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums}
.lssp-foot{position:absolute;left:0;right:0;bottom:var(--lssp-pad);z-index:3;display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:none}
.lssp-hint{font-size:12px;color:var(--lssp-muted);text-align:center;padding:0 12px}
.lssp-tray{pointer-events:auto;display:flex;gap:2px;padding:4px;border-radius:999px;background:var(--lssp-surface);box-shadow:0 0 0 1px rgba(20,20,30,.07),0 6px 18px -10px rgba(20,20,30,.25)}
.lssp-chip{appearance:none;border:0;margin:0;height:34px;padding:0 13px;border-radius:999px;background:transparent;color:var(--lssp-ink);font:inherit;font-size:13px;font-weight:500;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:.45em;transition:background-color .18s ease,color .18s ease,transform .18s cubic-bezier(.3,1.6,.5,1)}
.lssp-chip i{font-style:normal;color:var(--lssp-muted);font-variant-numeric:tabular-nums;transition:color .18s ease}
.lssp-chip:hover{background:rgba(20,20,30,.06)}
.lssp-chip:active{transform:scale(.95)}
.lssp-chip[aria-checked="true"]{background:var(--lssp-ink);color:var(--lssp-surface)}
.lssp-chip[aria-checked="true"] i{color:var(--lssp-surface);opacity:.6}
.lssp-chip:focus-visible{outline:2px solid var(--lssp-ink);outline-offset:2px}
.lssp-chip:disabled{cursor:default;opacity:.5}
.lssp-compact .lssp-chip{padding:0 7px;font-size:11.5px;gap:.32em;height:32px}
.lssp-compact .lssp-tray{padding:3px;gap:1px}
.lssp-compact .lssp-hint{font-size:11.5px}
.lssp-tiny .lssp-chip{padding:0 8px;font-size:11.5px}
.lssp-tiny .lssp-chip i{display:none}
.lssp-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
@media (prefers-reduced-motion:reduce){.lssp-chip{transition:none}}
`

export function StickerPeel({
  finish,
  defaultFinish = "prism",
  onFinishChange,
  finishes = ALL_FINISHES,
  art = DEFAULT_ART,
  artViewBox = "337 309 532 544",
  border = 0.055,
  paper = "#ffffff",
  backing = "#e4e4e8",
  backingInk = "#c6c6ce",
  backingText = "LOUIS STUDIOS",
  stuck,
  defaultStuck = true,
  onStuckChange,
  onPeel,
  onPeelEnd,
  removable = true,
  tearAt = 0.6,
  restick = true,
  restickDelay = 700,
  demo = false,
  controls = true,
  hotkeys = false,
  disabled = false,
  eyebrow = "Vinyl finish",
  hint = "Pull an edge to lift it. Hover to catch the light.",
  ariaLabel = "Sticker",
  scale = 1,
  background = "#f2f2f4",
  grid = "#e1e1e7",
  ink = "#1c1c1e",
  muted = "#77777d",
  surface = "#ffffff",
  font = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif',
  children,
  className,
  style,
}: StickerPeelProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const hitRef = React.useRef(null as HTMLDivElement | null)
  const underRef = React.useRef(null as HTMLDivElement | null)
  const readRef = React.useRef(null as HTMLDivElement | null)
  const liveRef = React.useRef(null as HTMLDivElement | null)
  const engineRef = React.useRef(null as Engine | null)
  const list = finishes.length ? finishes : ALL_FINISHES
  const [own, setOwn] = React.useState(defaultFinish as StickerFinish)
  const picked = finish !== undefined ? finish : own
  const current = list.indexOf(picked) >= 0 ? picked : list[0]
  const [box, setBox] = React.useState({ compact: false, tiny: false, pad: 22, title: 26 })
  const [reduced, setReduced] = React.useState(false)
  const controlled = finish !== undefined
  const cb = React.useRef({ onFinishChange, onStuckChange, onPeel, onPeelEnd, controlled, ariaLabel })
  cb.current = { onFinishChange, onStuckChange, onPeel, onPeelEnd, controlled, ariaLabel }

  const artKey = art.map((l) => l.fill + (l.atop ? "^" : "|") + l.d).join("~")
  const listKey = list.join(",")
  const buildKey = [artKey, artViewBox, border, paper, backing, backingInk, backingText, font].join("\u0001")
  const opts: Opts = {
    art,
    viewBox: artViewBox,
    border,
    paper,
    backing,
    backingInk,
    backingText,
    font,
    ink,
    surface,
    finish: current,
    finishes: list,
    removable,
    tearAt,
    autoRestick: restick && stuck === undefined,
    restickDelay,
    demo,
    demoFinishes: !controlled,
    reduced,
    scale,
    controls,
    disabled,
  }
  const optsRef = React.useRef(opts)
  optsRef.current = opts
  const builtKey = React.useRef(buildKey)

  React.useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return
    const mq = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
    const isReduced = !!mq && mq.matches
    setReduced(isReduced)
    let lastKind = ""
    const engine = createEngine(
      canvas,
      {
        layout(cx, cy, size) {
          const h = hitRef.current
          const u = underRef.current
          for (const el of [h, u]) {
            if (!el) continue
            el.style.left = cx - size / 2 + "px"
            el.style.top = cy - size / 2 + "px"
            el.style.width = size + "px"
            el.style.height = size + "px"
          }
        },
        status(kind, amount) {
          const pct = Math.round(amount * 100)
          const text = kind === "removed" ? "Peeled off" : kind === "lifted" ? "Lifted " + pct + "%" : "Stuck down"
          if (readRef.current) readRef.current.textContent = text
          const h = hitRef.current
          if (h) {
            h.setAttribute("aria-valuenow", String(pct))
            h.setAttribute("aria-valuetext", text)
            h.style.pointerEvents = kind === "removed" ? "none" : "auto"
          }
          if (kind !== lastKind) {
            if (lastKind && liveRef.current && (kind === "removed" || kind === "stuck")) liveRef.current.textContent = cb.current.ariaLabel + (kind === "removed" ? " peeled off" : " back in place")
            lastKind = kind
          }
          if (cb.current.onPeel) cb.current.onPeel(amount)
        },
        peelEnd(removed) {
          if (cb.current.onPeelEnd) cb.current.onPeelEnd(removed)
        },
        stuckChange(v) {
          if (cb.current.onStuckChange) cb.current.onStuckChange(v)
        },
        finish(id) {
          if (!cb.current.controlled) setOwn(id)
        },
      },
      { ...optsRef.current, reduced: isReduced },
      stuck !== undefined ? stuck : defaultStuck,
    )
    if (!engine) return
    engineRef.current = engine
    const measure = () => {
      const w = root.clientWidth
      const h = root.clientHeight
      if (w < 2 || h < 2) return
      engine.resize(w, h)
      const next = { compact: w < 470, tiny: w < 350, pad: Math.round(clamp(w * 0.034, 12, 26)), title: Math.round(clamp(Math.min(w, h) * 0.05, 21, 30)) }
      setBox((b) => (b.compact === next.compact && b.tiny === next.tiny && b.pad === next.pad && b.title === next.title ? b : next))
    }
    measure()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure)
      ro.observe(root)
    }
    window.addEventListener("resize", measure)
    let seen = true
    const vis = () => engine.setVisible(seen && !document.hidden)
    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((es) => {
        seen = es[es.length - 1].isIntersecting
        vis()
      })
      io.observe(root)
    }
    document.addEventListener("visibilitychange", vis)
    const onMq = () => setReduced(!!mq && mq.matches)
    if (mq && mq.addEventListener) mq.addEventListener("change", onMq)
    return () => {
      if (ro) ro.disconnect()
      if (io) io.disconnect()
      window.removeEventListener("resize", measure)
      document.removeEventListener("visibilitychange", vis)
      if (mq && mq.removeEventListener) mq.removeEventListener("change", onMq)
      engine.destroy()
      engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    const e = engineRef.current
    if (!e) return
    const rebuild = builtKey.current !== buildKey
    builtKey.current = buildKey
    e.setOptions(optsRef.current, rebuild)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildKey, listKey, current, removable, tearAt, restick, restickDelay, demo, controlled, reduced, scale, controls, disabled, ink, surface, stuck === undefined])

  React.useEffect(() => {
    if (stuck === undefined) return
    const e = engineRef.current
    if (e && e.isOff() === stuck) e.setStuck(stuck)
  }, [stuck])

  const choose = React.useCallback(
    (id: StickerFinish) => {
      if (!cb.current.controlled) setOwn(id)
      if (cb.current.onFinishChange) cb.current.onFinishChange(id)
      if (engineRef.current) engineRef.current.poke()
    },
    [],
  )

  const digit = React.useCallback(
    (e: { key: string; target: EventTarget | null; altKey: boolean; ctrlKey: boolean; metaKey: boolean }) => {
      if (disabled || e.altKey || e.ctrlKey || e.metaKey) return false
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return false
      const n = e.key.length === 1 ? e.key.charCodeAt(0) - 48 : 0
      if (n < 1 || n > list.length) return false
      choose(list[n - 1])
      return true
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disabled, listKey, choose],
  )

  React.useEffect(() => {
    if (!hotkeys) return
    const on = (e: KeyboardEvent) => {
      if (rootRef.current && e.target instanceof Node && rootRef.current.contains(e.target)) return
      digit(e)
    }
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  }, [hotkeys, digit])

  const local = (e: { clientX: number; clientY: number }) => {
    const root = rootRef.current
    const en = engineRef.current
    if (!root || !en) return { x: 0, y: 0 }
    const r = root.getBoundingClientRect()
    const c = en.center()
    const k = r.width > 0 && c.w > 0 ? c.w / r.width : 1
    return { x: (e.clientX - r.left) * k - c.x, y: (e.clientY - r.top) * k - c.y }
  }

  const onRootMove = (e: React.PointerEvent) => {
    const en = engineRef.current
    if (!en) return
    const p = local(e)
    en.pointer(p.x, p.y, true)
    const h = hitRef.current
    if (h && !disabled) h.style.cursor = en.isDragging() ? "grabbing" : en.hit(p.x, p.y) ? "grab" : "default"
  }

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const en = engineRef.current
    if (!en || disabled || (e.pointerType === "mouse" && e.button !== 0)) return
    const p = local(e)
    en.setHover(true)
    en.pointer(p.x, p.y, true)
    if (!en.hit(p.x, p.y)) return
    if (en.beginDrag(p.x, p.y)) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {}
      e.currentTarget.style.cursor = "grabbing"
    }
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const en = engineRef.current
    if (!en || !en.isDragging()) return
    const p = local(e)
    en.moveDrag(p.x, p.y)
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const en = engineRef.current
    if (!en) return
    if (en.isDragging()) en.endDrag()
    e.currentTarget.style.cursor = "grab"
    if (e.pointerType !== "mouse") en.setHover(false)
  }

  const onHitKey = (e: React.KeyboardEvent) => {
    const en = engineRef.current
    if (!en || disabled) return
    let used = true
    en.poke()
    if (e.key === "ArrowRight" || e.key === "ArrowUp") en.nudge(0.1)
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") en.nudge(-0.1)
    else if (e.key === "PageUp") en.nudge(0.25)
    else if (e.key === "PageDown") en.nudge(-0.25)
    else if (e.key === "Home" || e.key === "Escape") en.kbdSet(0)
    else if (e.key === "End") en.kbdSet(1)
    else if (e.key === " " || e.key === "Enter") en.toggle()
    else used = false
    if (used) e.preventDefault()
  }

  const onChipKey = (e: React.KeyboardEvent, i: number) => {
    let j = -1
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % list.length
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + list.length) % list.length
    else if (e.key === "Home") j = 0
    else if (e.key === "End") j = list.length - 1
    if (j < 0) return
    e.preventDefault()
    choose(list[j])
    const tray = e.currentTarget.parentElement
    const next = tray ? (tray.children[j] as HTMLElement | undefined) : undefined
    if (next) next.focus()
  }

  const vars = {
    "--lssp-ink": ink,
    "--lssp-muted": muted,
    "--lssp-surface": surface,
    "--lssp-pad": box.pad + "px",
    "--lssp-title": box.title + "px",
  } as React.CSSProperties
  const index = list.indexOf(current)

  return (
    <div
      ref={rootRef}
      className={"lssp-root" + (box.compact ? " lssp-compact" : "") + (box.tiny ? " lssp-tiny" : "") + (className ? " " + className : "")}
      style={{
        ...vars,
        backgroundColor: background,
        backgroundImage: `radial-gradient(circle at 1px 1px, ${grid} 1px, transparent 1.5px)`,
        backgroundSize: "24px 24px",
        color: ink,
        fontFamily: font,
        ...style,
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && engineRef.current) engineRef.current.setHover(true)
      }}
      onPointerLeave={() => {
        if (engineRef.current) engineRef.current.setHover(false)
      }}
      onPointerMove={onRootMove}
      onFocus={() => {
        if (engineRef.current) engineRef.current.setFocus(true)
      }}
      onBlur={() => {
        if (engineRef.current) engineRef.current.setFocus(false)
      }}
      onKeyDown={(e) => {
        if (digit(e)) e.preventDefault()
      }}
    >
      <style>{CSS}</style>
      {children != null && (
        <div ref={underRef} className="lssp-under">
          {children}
        </div>
      )}
      <canvas ref={canvasRef} className="lssp-canvas" aria-hidden="true" />
      <div
        ref={hitRef}
        className="lssp-hit"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-disabled={disabled || undefined}
        aria-keyshortcuts="ArrowRight ArrowLeft Space Escape"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onHitKey}
      />
      {controls && (
        <div className="lssp-head">
          {eyebrow ? <div className="lssp-eyebrow">{eyebrow}</div> : null}
          <div className="lssp-title">
            <i>{index + 1}</i>
            {FINISH_NAMES[current]}
          </div>
        </div>
      )}
      <div ref={readRef} className="lssp-read" style={controls ? undefined : { display: "none" }} aria-hidden="true" />
      {controls && (
        <div className="lssp-foot">
          {hint ? <div className="lssp-hint">{hint}</div> : null}
          <div className="lssp-tray" role="radiogroup" aria-label="Finish">
            {list.map((id, i) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === current}
                tabIndex={id === current ? 0 : -1}
                disabled={disabled}
                className="lssp-chip"
                onClick={() => choose(id)}
                onKeyDown={(e) => onChipKey(e, i)}
              >
                <i>{i + 1}</i>
                {FINISH_NAMES[id]}
              </button>
            ))}
          </div>
        </div>
      )}
      <div ref={liveRef} className="lssp-live" aria-live="polite" />
    </div>
  )
}

export default StickerPeel
