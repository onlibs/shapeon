import { Alert, AlertDescription, AlertRoot, AlertTitle } from '@shapeon/react/alert'
import { Button } from '@shapeon/react/button'
import { Dialog } from '@shapeon/react/dialog'
import { Input } from '@shapeon/react/input'
import {
  createToaster,
  ToastClose,
  Toaster,
  ToastRoot,
  ToastTitle,
  toaster,
  useToaster,
} from '@shapeon/react/toast'
import { useState } from 'react'
import { slowWork } from '../data'

const chat = createToaster()
const byHand = createToaster()
const work = slowWork()

function HookToaster() {
  const api = useToaster({
    toaster: byHand,
    label: 'By hand',
    placement: 'top-start',
    hotkey: false,
  })
  return (
    <div {...api.getRegionProps()}>
      {api.toasts.map((toast) => (
        <div key={toast.id} {...api.getToastProps(toast)}>
          <span {...api.getTitleProps()}>{toast.title}</span>
          <button {...api.getCloseProps(toast)}>×</button>
        </div>
      ))}
    </div>
  )
}

export function Messages() {
  const [retries, setRetries] = useState(0)
  const [closed, setClosed] = useState(0)
  const [alert, setAlert] = useState(false)
  const problem = () =>
    toaster.error({
      title: 'Not stored',
      description: 'No connection',
      duration: 0,
      action: { label: 'Retry', onClick: () => setRetries((n) => n + 1) },
    })
  return (
    <section aria-label="Messages">
      <h2>Toast, Alert</h2>
      <div className="row">
        <Button onClick={() => toaster.success('Stored')}>Toast ok</Button>
        <Button onClick={problem}>Toast problem</Button>
        <Button
          onClick={() =>
            toaster.promise(work(), {
              loading: 'Working',
              success: (times) => ({ title: `Worked ${times} time`, duration: 0 }),
              error: (error) => ({
                title: 'Broken',
                description: (error as Error).message,
                duration: 0,
              }),
            })
          }
        >
          Toast work
        </Button>
        <Button
          onClick={() =>
            toaster.show({
              id: 'short',
              title: <b>Short</b>,
              duration: 700,
              closable: false,
              onClose: () => setClosed((n) => n + 1),
            })
          }
        >
          Toast short
        </Button>
        <Button onClick={() => ['One', 'Two', 'Three'].map((title) => chat.show(title))}>
          Toast chat
        </Button>
        <Button onClick={() => byHand.show({ title: 'Made by hand', duration: 0 })}>
          Toast hook
        </Button>
        <Button onClick={() => toaster.dismiss()}>Toast none</Button>
        <Dialog trigger="Toast dialog" title="A window under toasts">
          <Input aria-label="Text under toasts" />
          <Button onClick={problem}>Toast inside</Button>
        </Dialog>
        <Button onClick={() => setAlert((on) => !on)}>Toggle alert</Button>
      </div>
      <Input aria-label="Text next to toasts" />
      {alert && (
        <Alert type="error" title="No place left" description="Remove something." className="box">
          <Button onClick={() => setAlert(false)}>Hide it</Button>
        </Alert>
      )}
      <AlertRoot type="info" role="note">
        <AlertTitle as="h3">Good to know</AlertTitle>
        <AlertDescription>This text is always here.</AlertDescription>
      </AlertRoot>
      <output data-testid="toasts">{`${retries} ${closed}`}</output>
      <Toaster />
      <Toaster
        toaster={chat}
        label="Chat"
        hotkey="Alt+C"
        placement="top"
        max={2}
        duration={600}
        className="chat"
      >
        {(toast) => (
          <ToastRoot className="message">
            <i>New:</i> <ToastTitle as="b" />
            <ToastClose as={Button}>Read</ToastClose>
            <span>{toast.id}</span>
          </ToastRoot>
        )}
      </Toaster>
      <HookToaster />
    </section>
  )
}
