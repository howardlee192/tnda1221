export const blessings = [
  { title: '心想事成', icon: 'blossom', ink: '#962345', paper: '#fae8e5', symbol: '梅花', description: '願心裡惦記的事，今年都能做成。' },
  { title: '四方貴人', icon: 'knot', ink: '#654075', paper: '#f2eafa', symbol: '如意結', description: '願一路遇見願意相助的人。' },
  { title: '身體健康', icon: 'gourd', ink: '#226349', paper: '#e2f0e2', symbol: '葫蘆', description: '願一家人身體安好，常常坐在一起吃飯。' },
  { title: '生意興隆', icon: 'coin', ink: '#935017', paper: '#fff0ca', symbol: '銅錢', description: '願新一年開門有客，收舖有笑。' },
  { title: '出入平安', icon: 'lantern', ink: '#3f506c', paper: '#e7eef2', symbol: '燈籠', description: '願每次出門，都平安回家。' },
  { title: '學業進步', icon: 'bamboo', ink: '#245e63', paper: '#d9efea', symbol: '竹葉', description: '願今年讀到喜歡的書，學會一直想學的事。' },
] as const

export type Wish = typeof blessings[number]

export function WishMark({wish}: {wish:Wish}) {
  return <svg className="wish-mark" aria-label={wish.symbol} role="img" viewBox="0 0 80 80">
    <use href={`${import.meta.env.BASE_URL}wishes.svg#${wish.icon}`} />
  </svg>
}

// Place each spray at the rotor centre. Direction and travel use viewport units
// so the same paths clear the title on a narrow portrait screen.
export function dressOpening(entrance:HTMLElement, wish:Wish) {
  entrance.classList.add('wish-opening')
  entrance.style.setProperty('--wish-ink',wish.ink)
  const imprint = entrance.querySelector<HTMLElement>('.imprint')!
  const wheel = imprint.querySelector('svg')!
  const hub = document.createElement('div')
  hub.className = 'wish-hub'
  const title = document.createElement('div')
  title.className = 'wish-title'
  title.textContent = wish.title
  imprint.replaceChildren(hub,title)
  hub.append(wheel)
  for (let i=0;i<24;i++) {
    const side = i%2===0 ? 1 : -1
    const n = Math.floor(i/2)
    const rise = [-31,8,-11,24,-23,14,-35,-3,30,-17,3,-28][n]
    const distance = [34,42,31,40,45,32,19,46,29,40,26,36][n]
    const particle = document.createElementNS('http://www.w3.org/2000/svg','svg')
    const mark = document.createElementNS(particle.namespaceURI,'use')
    mark.setAttribute('href',import.meta.env.BASE_URL + 'wishes.svg#' + wish.icon)
    particle.append(mark)
    particle.setAttribute('viewBox','0 0 80 80')
    particle.classList.add('wind-gift')
    particle.style.cssText = [
      '--x:'+side*distance+'vw','--y:'+(rise+(side===1?0:4))+'svh',
      '--mobile-y:'+(rise > 0 ? [4,6,8][n%3] : rise)+'svh',
      '--spin:'+side*(14+n%4*9)+'deg','--size:'+(4+(n%3)*1.7)+'vmin',
      'animation-delay:'+(0.19+i*.054)+'s',
    ].join(';')
    hub.append(particle)
  }
}
