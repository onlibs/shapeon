import { Button } from '@shapeon/react/button'
import { Toaster, toaster } from '@shapeon/react/toast'

const save = () => new Promise((done) => setTimeout(done, 1500))

export function Messages() {
  return (
    <div className="row">
      <Button onClick={() => toaster.success('Saved')}>Success</Button>
      <Button
        onClick={() =>
          toaster.error({
            title: 'Not sent',
            description: 'No connection.',
            action: { label: 'Retry', onClick: () => toaster.info('Sending again') },
          })
        }
      >
        Error with an action
      </Button>
      <Button
        onClick={() =>
          toaster.promise(save(), { loading: 'Saving…', success: 'Saved', error: 'Not saved' })
        }
      >
        Work that takes time
      </Button>
      {/* Once on the page; the toasts show here. */}
      <Toaster />
    </div>
  )
}
