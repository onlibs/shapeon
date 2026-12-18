import { useSelect } from '@shapeon/react/select'
import { cities } from './data'

export function CityHook() {
  const select = useSelect({ items: cities, name: 'city' })
  return (
    <div {...select.getRootProps()}>
      <label {...select.getLabelProps()}>City</label>
      <button {...select.getTriggerProps()}>{select.item?.label ?? 'Choose a city'}</button>
      {select.open && (
        <div {...select.getPositionerProps()}>
          <div {...select.getContentProps()}>
            {cities.map((city) => (
              <div key={city.value} {...select.getItemProps(city)}>
                {city.label}
              </div>
            ))}
          </div>
        </div>
      )}
      <select {...select.getHiddenSelectProps()}>
        {select.hiddenOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
