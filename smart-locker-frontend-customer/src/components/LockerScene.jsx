export default function LockerScene() {
  return (
    <div className="locker-scene" aria-hidden="true">
      <div className="locker-scene__cabinet">
        <div className="locker-scene__top">
          <span />
          <span />
          <span />
        </div>
        <div className="locker-scene__doors">
          {[1, 2].map((number) => (
            <div className="locker-scene__door" key={number}>
              <span className="locker-scene__number">0{number}</span>
              <span className="locker-scene__vent" />
              <span className="locker-scene__handle" />
              <span className="locker-scene__reader">
                <span />
              </span>
            </div>
          ))}
        </div>
        <div className="locker-scene__base" />
      </div>
      <div className="locker-scene__floor" />
    </div>
  )
}
