import { Button } from '@shapeon/react/button'
import { Checkbox, useCheckbox } from '@shapeon/react/checkbox'
import { CheckboxGroup, CheckboxGroupRoot, type ItemData } from '@shapeon/react/checkbox-group'
import { Field } from '@shapeon/react/field'
import {
  RadioGroup,
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemLabel,
  RadioGroupLabel,
  RadioGroupRoot,
} from '@shapeon/react/radio-group'
import { Switch } from '@shapeon/react/switch'
import { Textarea } from '@shapeon/react/textarea'
import { useState } from 'react'
import { chores, days, langs, plans, tasks } from '../data'

function HookCheckbox() {
  const checkbox = useCheckbox({ defaultChecked: true })
  return (
    <label {...checkbox.getRootProps()}>
      <input {...checkbox.getInputProps()} />
      <span {...checkbox.getLabelProps()}>By hand: {checkbox.checked ? 'on' : 'off'}</span>
    </label>
  )
}

export function Choices() {
  const [sent, setSent] = useState('')
  const [off, setOff] = useState(false)
  const [done, setDone] = useState<string[]>(['Write'])
  const [lang, setLang] = useState<string | null>()
  const [price, setPrice] = useState<number>()
  const [blurs, setBlurs] = useState(0)
  const [picked, setPicked] = useState<number[]>()
  const [chosen, setChosen] = useState<string[]>([])
  return (
    <section aria-label="Choices">
      <h2>Checkbox, Switch, Radio, Textarea, CheckboxGroup</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <fieldset disabled={off}>
          <Field description="Read them first.">
            <Checkbox name="terms" required indicator="✓">
              I agree
            </Checkbox>
          </Field>
          <Checkbox name="news" value={7} defaultChecked>
            News
          </Checkbox>
          <Checkbox name="locked" defaultChecked readOnly>
            Locked
          </Checkbox>
          <Switch name="alerts" defaultChecked onBlur={() => setBlurs((n) => n + 1)}>
            Alerts
          </Switch>
          <Field label="Plan" description="You can change it later.">
            <RadioGroup
              name="plan"
              items={plans}
              defaultValue={2}
              onValueChange={(_, { item }) => setPrice(item?.price)}
              renderItem={(item) => `${item.label}, $${item.price}`}
            />
          </Field>
          <RadioGroup name="tier" label="Fixed tier" items={plans} defaultValue={1} readOnly />
          <Field label="Note">
            <Textarea name="note" rows={2} autoResize defaultValue="One" />
          </Field>
          <Field label="Days" description="Pick any.">
            <CheckboxGroup
              name="days"
              items={days}
              defaultValue={[2]}
              orientation="horizontal"
              onValueChange={setPicked}
            />
          </Field>
        </fieldset>
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
          <Button onClick={() => setOff((on) => !on)}>Toggle fieldset</Button>
        </div>
        <RadioGroupRoot
          items={langs}
          value={lang}
          onValueChange={setLang}
          orientation="horizontal"
          onBlur={() => setBlurs((n) => n + 1)}
        >
          <RadioGroupLabel>Site language</RadioGroupLabel>
          {langs.map((item) => (
            <RadioGroupItem key={item.value} item={item}>
              <RadioGroupItemLabel />
              <RadioGroupItemControl />
            </RadioGroupItem>
          ))}
        </RadioGroupRoot>
      </form>
      <div className="row">
        <Checkbox
          aria-label="All tasks"
          checked={done.length === tasks.length}
          indeterminate={done.length > 0 && done.length < tasks.length}
          onCheckedChange={(checked) => setDone(checked ? tasks : [])}
        />
        {tasks.map((task) => (
          <Checkbox
            key={task}
            checked={done.includes(task)}
            onCheckedChange={(checked) =>
              setDone((now) => (checked ? [...now, task] : now.filter((name) => name !== task)))
            }
          >
            {task}
          </Checkbox>
        ))}
        <Checkbox checked={false} onCheckedChange={() => setBlurs((n) => n + 100)}>
          Refused
        </Checkbox>
        <Switch disabled>Disabled switch</Switch>
        <HookCheckbox />
        <Button onClick={() => setLang(null)}>Clear language</Button>
      </div>
      {/* Without items, the type of the values is told. */}
      <CheckboxGroupRoot<ItemData<string>>
        aria-label="Chores"
        value={chosen}
        onValueChange={setChosen}
        className="row"
      >
        <Checkbox
          aria-label="All chores"
          checked={chosen.length === chores.length}
          indeterminate={chosen.length > 0 && chosen.length < chores.length}
          onCheckedChange={(checked) => setChosen(checked ? chores : [])}
        />
        {chores.map((chore) => (
          <Checkbox key={chore} value={chore}>
            {chore}
          </Checkbox>
        ))}
      </CheckboxGroupRoot>
      <output data-testid="choices">{sent}</output>
      <output data-testid="groups">{JSON.stringify({ picked: picked ?? null, chosen })}</output>
      <output data-testid="chosen">
        {JSON.stringify({ lang: lang ?? null, price: price ?? null, blurs })}
      </output>
    </section>
  )
}
