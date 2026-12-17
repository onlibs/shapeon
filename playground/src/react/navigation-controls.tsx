import { Avatar, AvatarFallback, AvatarImage, AvatarRoot, useAvatar } from '@shapeon/react/avatar'
import { Button } from '@shapeon/react/button'
import { Input } from '@shapeon/react/input'
import {
  Pagination,
  PaginationEllipsis,
  PaginationNext,
  PaginationPage,
  PaginationPages,
  PaginationPrevious,
  PaginationRoot,
  usePagination,
} from '@shapeon/react/pagination'
import { Tabs, TabsContent, TabsList, TabsRoot, TabsTrigger, useTabs } from '@shapeon/react/tabs'
import { type ComponentProps, useState } from 'react'
import { brokenPhoto, drawing, photo, steps } from '../data'

function HookTabs() {
  const tabs = useTabs<string>({ value: undefined, defaultValue: null })
  return (
    <div {...tabs.getRootProps()}>
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role is in the attributes. */}
      <div {...tabs.getListProps()} aria-label="Hook tabs">
        {['left', 'right'].map((value) => (
          <button key={value} {...tabs.getTriggerProps({ value })}>
            {value}
          </button>
        ))}
      </div>
      {tabs.value && (
        <div {...tabs.getContentProps(tabs.value)}>{`Panel on the ${tabs.value}`}</div>
      )}
    </div>
  )
}

function HookAvatar() {
  const avatar = useAvatar({ src: brokenPhoto, name: 'hook' })
  return (
    <span {...avatar.getRootProps()}>
      {avatar.status === 'error' ? (
        <b {...avatar.getFallbackProps()}>{avatar.initials}</b>
      ) : (
        // biome-ignore lint/a11y/useAltText: it is in the attributes.
        <img {...avatar.getImageProps()} />
      )}
    </span>
  )
}

function HookPagination() {
  const pagination = usePagination({ pageCount: 3, defaultPage: 9, label: 'Hook pages' })
  return (
    <nav {...pagination.getRootProps()}>
      {pagination.items.map((item) =>
        typeof item === 'number' ? (
          <button key={item} {...pagination.getPageProps(item)}>
            {item}
          </button>
        ) : null,
      )}
    </nav>
  )
}

/** What a router gives: a component that takes `href`. */
const RouterLink = (props: ComponentProps<'a'>) => (
  <a data-router="" {...props}>
    {props.children}
  </a>
)

export function Navigation() {
  const [step, setStep] = useState<number | null>()
  const [shown, setShown] = useState(steps)
  const [src, setSrc] = useState<string | undefined>(brokenPhoto)
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  return (
    <section aria-label="Navigation">
      <h2>Tabs, Avatar, Pagination</h2>
      <Tabs
        aria-label="Steps"
        items={shown}
        onValueChange={setStep}
        renderItem={(item) => `${item.label} (${item.count})`}
      />
      <Tabs
        aria-label="Same step"
        items={steps}
        value={step}
        onValueChange={setStep}
        renderContent={(item) => <b>{item.count}</b>}
      />
      <div className="row">
        <Button onClick={() => setShown(steps.filter((item) => item.value !== 2))}>
          Drop step
        </Button>
        <Button onClick={() => setStep(null)}>No step</Button>
      </div>
      <TabsRoot defaultValue="the text" orientation="vertical" activation="manual" className="row">
        <TabsList aria-label="Editor">
          <TabsTrigger value="the text">Words</TabsTrigger>
          <TabsTrigger value="off" disabled>
            Off
          </TabsTrigger>
          <TabsTrigger value="the look">Look</TabsTrigger>
        </TabsList>
        <TabsContent value="the text" keepMounted>
          <Input aria-label="Words in a panel" />
        </TabsContent>
        <TabsContent value="the look">Colors</TabsContent>
      </TabsRoot>
      <HookTabs />
      <output data-testid="step">{JSON.stringify({ step })}</output>

      <div className="row">
        <Avatar src={photo} name="Good Photo" imageProps={{ loading: 'lazy' }} />
        <Avatar src={drawing} name="Drawn Photo" />
        <Avatar src={src} name="Ali oʻgʻli Valiyev" />
        <Avatar name="Nobody" alt="" fallback={<i>?</i>} />
        <AvatarRoot src={brokenPhoto} name="Çiğdem" className="square">
          <AvatarImage />
          <AvatarFallback />
        </AvatarRoot>
        <HookAvatar />
        <Button onClick={() => setSrc(photo)}>Right photo</Button>
        <Button onClick={() => setSrc(undefined)}>No photo</Button>
      </div>

      <Pagination pageCount={20} page={page} onPageChange={setPage} disabled={busy} />
      <Button onClick={() => setBusy((on) => !on)}>Toggle pages</Button>
      <Pagination
        label="Linked pages"
        pageCount={3}
        page={page}
        href="?page={page}#{page}"
        linkAs={RouterLink}
        onClick={(event) => {
          event.preventDefault()
          const link = (event.target as Element).closest('a[href]')
          if (link) setPage(Number(link.getAttribute('href')?.split('#')[1]))
        }}
      />
      <PaginationRoot
        label="Drawn pages"
        pageLabel="№ {page}"
        pageCount={9}
        defaultPage={5}
        siblings={0}
      >
        <PaginationPages>
          {(item) =>
            typeof item === 'number' ? (
              <PaginationPage page={item} as={Button}>
                № {item}
              </PaginationPage>
            ) : (
              <PaginationEllipsis>{item}</PaginationEllipsis>
            )
          }
        </PaginationPages>
        <PaginationPrevious>←</PaginationPrevious>
        <PaginationNext>→</PaginationNext>
      </PaginationRoot>
      <HookPagination />
      <output data-testid="page">{page}</output>
    </section>
  )
}
