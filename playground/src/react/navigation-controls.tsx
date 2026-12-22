import {
  Accordion,
  AccordionContent,
  AccordionHeading,
  AccordionIndicator,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
  useAccordion,
} from '@shapeon/react/accordion'
import { Avatar, AvatarFallback, AvatarImage, AvatarRoot, useAvatar } from '@shapeon/react/avatar'
import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsRoot,
  BreadcrumbsSeparator,
} from '@shapeon/react/breadcrumbs'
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
import {
  Progress,
  ProgressRoot,
  ProgressTrack,
  ProgressValueText,
  useProgress,
} from '@shapeon/react/progress'
import { Tabs, TabsContent, TabsList, TabsRoot, TabsTrigger, useTabs } from '@shapeon/react/tabs'
import { type ComponentProps, useState } from 'react'
import { brokenPhoto, drawing, photo, questions, steps } from '../data'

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

function HookAccordion() {
  const accordion = useAccordion({ collapsible: false, defaultValue: ['x'] })
  return (
    <div {...accordion.getRootProps()}>
      {['x', 'y'].map((value) => (
        <div key={value} {...accordion.getItemProps({ value })}>
          <h3 {...accordion.getHeadingProps()}>
            <button {...accordion.getTriggerProps({ value })}>{`Hook ${value}`}</button>
          </h3>
          {accordion.isOpen(value) && (
            <div {...accordion.getContentProps({ value })}>{`Open ${value}`}</div>
          )}
        </div>
      ))}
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

function HookProgress() {
  const progress = useProgress({ value: 25, label: 'Hook progress' })
  return (
    <div {...progress.getRootProps()}>
      <span {...progress.getLabelProps()}>Hook progress</span>
      <span {...progress.getRangeProps()} />
    </div>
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
  const [answers, setAnswers] = useState<(string | number)[]>([])
  const [src, setSrc] = useState<string | undefined>(brokenPhoto)
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(1)
  return (
    <section aria-label="Navigation">
      <h2>Tabs, Accordion, Avatar, Pagination, Breadcrumbs, Progress</h2>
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

      <Accordion items={questions} onValueChange={setAnswers} />
      <output data-testid="answers">{JSON.stringify(answers)}</output>
      <AccordionRoot multiple defaultValue={['words']}>
        {['words', 'look'].map((value) => (
          <AccordionItem key={value} value={value}>
            <AccordionHeading>
              <AccordionTrigger>
                {`Part ${value}`}
                <AccordionIndicator />
              </AccordionTrigger>
            </AccordionHeading>
            <AccordionContent keepMounted>
              <Input aria-label={`Words in ${value}`} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </AccordionRoot>
      <HookAccordion />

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

      <Breadcrumbs
        items={[
          { label: 'Home', href: '#home' },
          { label: 'Shop' },
          { label: 'Phones', href: '#phones' },
        ]}
        linkAs={RouterLink}
      />
      <BreadcrumbsRoot label="Drawn path" separator="›">
        <BreadcrumbsList>
          <BreadcrumbsItem>
            <BreadcrumbsLink href="#start">Start</BreadcrumbsLink>
            <BreadcrumbsSeparator />
          </BreadcrumbsItem>
          <BreadcrumbsItem>
            <BreadcrumbsLink current>Settings</BreadcrumbsLink>
          </BreadcrumbsItem>
        </BreadcrumbsList>
      </BreadcrumbsRoot>

      <Progress label="Upload" value={sent} max={4} valueText="{value} of {max} files" />
      <Progress aria-label="Loading" />
      <ProgressRoot aria-label="Drawn upload" value={sent} max={4}>
        <ProgressTrack />
        <ProgressValueText>{`${sent} / 4`}</ProgressValueText>
      </ProgressRoot>
      <HookProgress />
      <div className="row">
        <Button onClick={() => setSent((count) => Math.min(count + 1, 4))}>Send file</Button>
        <Button onClick={() => setSent(0)}>Start over</Button>
      </div>
    </section>
  )
}
