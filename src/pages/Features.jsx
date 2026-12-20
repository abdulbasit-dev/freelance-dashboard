import { LIVE, IDEAS } from '../lib/features'
import { PageHeader } from '../components/ui'

function Item({ icon: Icon, name, text, idea }) {
  return (
    <div className="feat">
      <span className="lead">
        <Icon aria-hidden="true" />
      </span>
      <div>
        <h3>
          {name}
          {idea && <span className="tagline">Not built yet</span>}
        </h3>
        <p>{text}</p>
      </div>
    </div>
  )
}

export default function Features() {
  return (
    <>
      <PageHeader title="Features" />
      <p className="feat-intro">Everything this dashboard does today, and what could be added next.</p>
      {LIVE.map((g) => (
        <section key={g.group}>
          <div className="sec">
            <h2>{g.group}</h2>
          </div>
          <div className="feat-grid feat-grid-wrap">
            {g.items.map((i) => (
              <Item key={i.name} {...i} />
            ))}
          </div>
        </section>
      ))}
      <section>
        <div className="sec">
          <h2>Ideas for later</h2>
          <span className="sub">Say which ones you want</span>
        </div>
        <div className="feat-grid feat-grid-wrap">
          {IDEAS.map((i) => (
            <Item key={i.name} {...i} idea />
          ))}
        </div>
      </section>
    </>
  )
}
