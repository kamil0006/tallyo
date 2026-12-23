import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLearning, type Project, type ProjectStatus } from '../../../context/LearningContext'
import { ChoiceField, FormActions, TextField } from '../LearningFields'
import { LearningModal } from '../LearningModal'

type Priority = NonNullable<Project['priority']>

/** Adds a project, or edits the one given. */
export function ProjectForm({ project, onClose }: { project?: Project; onClose: () => void }) {
  const { t } = useTranslation('learning')
  const learning = useLearning()
  const [name, setName] = useState(project?.name ?? '')
  const [description, setDescription] = useState(project?.description ?? '')
  const [tech, setTech] = useState(project?.tech ?? '')
  const [url, setUrl] = useState(project?.url ?? '')
  const [githubUrl, setGithubUrl] = useState(project?.githubUrl ?? '')
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'w_trakcie')
  const [priority, setPriority] = useState<Priority | ''>(project ? (project.priority ?? '') : 'sredni')
  const [nextStep, setNextStep] = useState(project?.nextStep ?? '')
  if (!learning) return null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const data: Omit<Project, 'id'> = {
      name: name.trim(),
      description: description.trim() || undefined,
      tech: tech.trim() || undefined,
      url: url.trim() || undefined,
      githubUrl: githubUrl.trim() || undefined,
      status,
      priority: priority || undefined,
      nextStep: nextStep.trim() || undefined,
    }
    if (project) learning.updateProject(project.id, data)
    else learning.addProject(data)
    onClose()
  }

  return (
    <LearningModal onClose={onClose} title={project ? t('projects.editTitle') : t('projects.addProject')}>
      <form onSubmit={submit} className="space-y-4">
        <TextField label={t('projects.name')} value={name} onChange={setName} required autoFocus />
        <TextField label={t('projects.description')} value={description} onChange={setDescription} />
        <ChoiceField
          label={t('projects.status')}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'pomysl', label: t('projects.statusIdea') },
            { value: 'w_trakcie', label: t('projects.statusInProgress') },
            { value: 'mvp', label: t('projects.statusMvp') },
            { value: 'ukonczony', label: t('projects.statusCompleted') },
            { value: 'porzucony', label: t('projects.statusAbandoned') },
          ]}
        />
        <ChoiceField
          label={t('projects.priority')}
          value={priority}
          onChange={setPriority}
          options={[
            { value: 'niski', label: t('projects.priorityLow') },
            { value: 'sredni', label: t('projects.priorityMedium') },
            { value: 'wysoki', label: t('projects.priorityHigh') },
          ]}
        />
        <TextField
          label={t('projects.nextStep')}
          value={nextStep}
          onChange={setNextStep}
          placeholder={t('projects.nextStepPlaceholder')}
        />
        <TextField
          label={t('projects.tech')}
          value={tech}
          onChange={setTech}
          placeholder={t('projects.techPlaceholder')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t('projects.url')} type="url" value={url} onChange={setUrl} />
          <TextField label={t('projects.github')} type="url" value={githubUrl} onChange={setGithubUrl} />
        </div>
        <FormActions
          submitLabel={project ? t('common.save') : t('projects.addProject')}
          disabled={!name.trim()}
          onCancel={onClose}
        />
      </form>
    </LearningModal>
  )
}
