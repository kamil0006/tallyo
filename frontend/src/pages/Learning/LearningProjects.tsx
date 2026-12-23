import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { ExternalLink, Github } from 'lucide-react'
import {
  LearningEmpty,
  LearningGroup,
  LearningItem,
  LearningPageHeader,
  learningItemLinkClass,
} from '../../components/learning/LearningList'
import { ProjectForm } from '../../components/learning/forms/ProjectForm'
import { useUndoDelete } from '../../components/learning/UndoToast'
import { SafeExternalLink } from '../../components/SafeExternalLink'
import { useLearning, type Project, type ProjectStatus } from '../../context/LearningContext'

const GROUPS: { status: ProjectStatus; labelKey: string; collapsed?: boolean }[] = [
  { status: 'w_trakcie', labelKey: 'groupInProgress' },
  { status: 'mvp', labelKey: 'groupMvp' },
  { status: 'pomysl', labelKey: 'groupIdeas' },
  { status: 'ukonczony', labelKey: 'groupCompleted', collapsed: true },
  { status: 'porzucony', labelKey: 'groupAbandoned', collapsed: true },
]

export function LearningProjects() {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  /** Open form; an empty object means a new project. */
  const [form, setForm] = useState<{ project?: Project } | null>(null)
  const { pendingId, toast, scheduleDelete } = useUndoDelete<Project>(
    useCallback((id) => learning?.deleteProject(id), [learning])
  )
  if (!learning) return null

  const projects = learning.projects.filter((p) => p.id !== pendingId)

  const renderProject = (p: Project) => {
    const open = p.status !== 'ukonczony' && p.status !== 'porzucony'
    return (
      <LearningItem
        key={p.id}
        title={p.name}
        badge={
          open && p.priority === 'wysoki' ? (
            <span className="rounded-md bg-(--warning)/15 px-2 py-0.5 text-xs text-(--warning)">
              {t('projects.highPriority')}
            </span>
          ) : undefined
        }
        highlight={open && p.nextStep ? t('common.next', { step: p.nextStep }) : undefined}
        meta={[p.description, p.tech]}
        actions={
          <>
            {p.githubUrl && (
              <SafeExternalLink href={p.githubUrl} className={learningItemLinkClass} title="GitHub">
                <Github className="h-4 w-4" aria-hidden />
                <span className="sr-only">GitHub</span>
              </SafeExternalLink>
            )}
            {p.url && (
              <SafeExternalLink href={p.url} className={learningItemLinkClass} title={t('projects.open')}>
                <ExternalLink className="h-4 w-4" aria-hidden />
                <span className="sr-only">{t('projects.open')}</span>
              </SafeExternalLink>
            )}
          </>
        }
        onEdit={() => setForm({ project: p })}
        onDelete={() => scheduleDelete(p, p.name)}
      />
    )
  }

  return (
    <div className="space-y-6">
      <LearningPageHeader
        title={t('layout.navProjects')}
        addLabel={t('projects.addProject')}
        onAdd={() => setForm({})}
      />
      {projects.length === 0 && <LearningEmpty>{t('projects.emptyMessage')}</LearningEmpty>}
      {GROUPS.map((group) => (
        <LearningGroup
          key={group.status}
          title={t(`projects.${group.labelKey}`)}
          items={projects.filter((p) => p.status === group.status)}
          renderItem={renderProject}
          collapsed={group.collapsed}
        />
      ))}
      {form && <ProjectForm project={form.project} onClose={() => setForm(null)} />}
      <AnimatePresence>{toast}</AnimatePresence>
    </div>
  )
}
