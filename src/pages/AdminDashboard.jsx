import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, BookOpen, Check, ChevronDown, Cpu, FilePlus2, FolderKanban, LayoutDashboard, LogOut, Mail, Pencil, Plus, Settings2, Tags, Trash2, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { LoadingState } from '../components/LoadingState'
import { articles, normalizeCollection, profile, projects } from '../data/portfolio'
import { usePortfolioData } from '../hooks/usePortfolioData'
import { apiRequest } from '../services/api'
import { useClerk } from '@clerk/react'

const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'technologies', label: 'Technologies', icon: Cpu },
  { id: 'articles', label: 'Journal', icon: BookOpen },
  { id: 'messages', label: 'Messages', icon: Mail },
]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { signOut } = useClerk()
  const [activeSection, setActiveSection] = useState('overview')
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [showArticleForm, setShowArticleForm] = useState(false)
  const [showTechnologyForm, setShowTechnologyForm] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [editingProfileSection, setEditingProfileSection] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formNotice, setFormNotice] = useState('')
  const profileQuery = usePortfolioData('/profile', profile)
  const projectsQuery = usePortfolioData('/projects', projects)
  const messagesQuery = usePortfolioData('/admin/messages')
  const articlesQuery = usePortfolioData('/articles', articles)
  const technologiesQuery = usePortfolioData('/technologies', [])
  const hasError = messagesQuery.error
  const isLoading = messagesQuery.isLoading
  const needsSignIn = messagesQuery.error?.status === 401 || messagesQuery.error?.status === 403
  const profileData = profileQuery.data?.data || profileQuery.data || profile
  const projectList = normalizeCollection(projectsQuery.data?.data || projectsQuery.data)
  const messageList = normalizeCollection(messagesQuery.data?.data || messagesQuery.data)
  const articleList = normalizeCollection(articlesQuery.data?.data || articlesQuery.data)
  const technologyList = normalizeCollection(technologiesQuery.data?.data || technologiesQuery.data)
  const ownerName = profileData.displayName || profileData.name || 'Your name here'
  const ownerInitials = ownerName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  async function handleSaveProfile(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const value = (name, fallback = '') => values.has(name) ? values.get(name) : fallback
    const socialUrl = (label) => profileData.socialLinks?.find((link) => link.label === label)?.url || ''
    setSaving(true)
    setFormNotice('')
    try {
      await apiRequest('/admin/profile', {
        method: 'PUT',
        body: {
          displayName: value('name', profileData.displayName || profileData.name || ''),
          headline: value('headline', profileData.headline || ''),
          shortBio: value('shortBio', profileData.shortBio || ''),
          biography: value('biography', profileData.biography || ''),
          location: value('location', profileData.location || ''),
          availability: value('availability', profileData.availability || ''),
          educationQualification: value('educationQualification', profileData.educationQualification || ''),
          educationInstitution: value('educationInstitution', profileData.educationInstitution || ''),
          educationYear: value('educationYear', profileData.educationYear || ''),
          currentFocus: value('currentFocus', profileData.currentFocus || ''),
          interests: String(value('interests', (profileData.interests || []).join(', '))).split(',').map((interest) => interest.trim()).filter(Boolean),
          contactEmail: String(value('contactEmail', profileData.contactEmail || profileData.email || '')).trim() || null,
          githubUrl: String(value('githubUrl', socialUrl('GitHub'))).trim() || null,
          linkedinUrl: String(value('linkedinUrl', socialUrl('LinkedIn'))).trim() || null,
        },
      })
      await profileQuery.mutate()
      setFormNotice('Profile updated in the connected portfolio API.')
      setEditingProfileSection(null)
    } catch (error) {
      setFormNotice(`${error.message} The profile was not saved.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveProject(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const projectId = editingProject?.id || editingProject?.slug
    const title = String(values.get('title')).trim()
    setSaving(true)
    setFormNotice('')
    try {
      await apiRequest(projectId ? `/admin/projects/${encodeURIComponent(projectId)}` : '/admin/projects', {
        method: projectId ? 'PUT' : 'POST',
        body: {
          title,
          slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          category: values.get('category'),
          summary: values.get('summary'),
          description: values.get('summary'),
          outcome: values.get('goal'),
          imageUrl: String(values.get('imageUrl')).trim() || null,
          technologyIds: values.getAll('technologyIds'),
          status: String(values.get('status')).toUpperCase(),
          featured: values.get('featured') === 'on',
        },
      })
      await projectsQuery.mutate()
      form.reset()
      setShowProjectForm(false)
      setEditingProject(null)
      setFormNotice(projectId ? 'Project updated in the connected portfolio API.' : 'Project saved to the connected portfolio API.')
    } catch (error) {
      setFormNotice(`${error.message} The project was not saved.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteProject(project) {
    if (!window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return
    setSaving(true)
    setFormNotice('')
    try {
      await apiRequest(`/admin/projects/${encodeURIComponent(project.id || project.slug)}`, { method: 'DELETE' })
      await projectsQuery.mutate()
      setFormNotice('Project removed from the connected portfolio API.')
    } catch (error) {
      setFormNotice(`${error.message} The project was not deleted.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateArticle(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const title = String(values.get('title')).trim()
    setSaving(true)
    setFormNotice('')
    try {
      const article = await apiRequest('/admin/articles', {
        method: 'POST',
        body: {
          title,
          slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          excerpt: values.get('excerpt'),
          content: values.get('content'),
        },
      })
      if (values.get('status') === 'published') {
        await apiRequest(`/admin/articles/${encodeURIComponent(article.id)}/publish`, { method: 'PATCH' })
      }
      await articlesQuery.mutate()
      form.reset()
      setShowArticleForm(false)
      setFormNotice('Journal entry saved to the connected portfolio API.')
    } catch (error) {
      setFormNotice(`${error.message} The journal entry was not saved.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateTechnology(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setSaving(true)
    setFormNotice('')
    try {
      await apiRequest('/admin/technologies', {
        method: 'POST',
        body: {
          name: values.get('name'),
          category: values.get('category'),
          iconName: String(values.get('iconName')).trim() || null,
          description: String(values.get('description')).trim() || null,
          sortOrder: Number(values.get('sortOrder') || 0),
        },
      })
      await technologiesQuery.mutate()
      form.reset()
      setShowTechnologyForm(false)
      setFormNotice('Technology added to the catalog.')
    } catch (error) {
      setFormNotice(`${error.message} The technology was not added.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteTechnology(technology) {
    if (!window.confirm(`Remove “${technology.name}” from the technology catalog?`)) return
    setSaving(true)
    setFormNotice('')
    try {
      await apiRequest(`/admin/technologies/${encodeURIComponent(technology.id)}`, { method: 'DELETE' })
      await technologiesQuery.mutate()
      setFormNotice('Technology removed from the catalog.')
    } catch (error) {
      setFormNotice(`${error.message} The technology was not removed.`)
    } finally {
      setSaving(false)
    }
  }

  async function handleSignOut() {
    await signOut()
    navigate('/admin', { replace: true })
  }

  if (isLoading) return <main className="admin-loading"><LoadingState label="Checking your admin session…" /></main>
  if (hasError || !projectsQuery.data || !messagesQuery.data || !articlesQuery.data) {
    return (
      <main className="admin-locked">
        <div className="admin-locked__mark"><Settings2 aria-hidden="true" /></div>
        <span className="eyebrow">Private workspace</span>
        <h1>{needsSignIn ? 'Your session needs a refresh.' : 'The admin API isn’t connected.'}</h1>
        <p>{needsSignIn ? 'Please sign in again to verify your access.' : 'This page stays locked until the portfolio backend provides your authenticated admin data. No browser-only auth fallback is used.'}</p>
        <Link className="button button--ink" to="/admin">Continue to sign in <ArrowUpRight aria-hidden="true" /></Link>
        <Link className="admin-locked__back" to="/">Back to the public portfolio</Link>
      </main>
    )
  }

  return (
    <main className="admin-app">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/admin/dashboard"><span className="brand-mark__symbol">i.</span><span>the inquisitive<br />builder<small>STUDIO DESK</small></span></Link>
        <span className="admin-sidebar__label">WORKSPACE</span>
        <nav aria-label="Admin navigation" className="admin-side-nav">
          {sections.map(({ id, label, icon: Icon }) => <button key={id} className={`admin-side-nav__item${activeSection === id ? ' is-active' : ''}`} type="button" onClick={() => { setActiveSection(id); setShowProjectForm(false); setShowArticleForm(false); setEditingProject(null) }}><Icon aria-hidden="true" />{label}{id === 'messages' && messageList.length > 0 && <span>{messageList.length}</span>}</button>)}
        </nav>
        <div className="admin-sidebar__bottom"><div className="admin-profile"><span className="admin-profile__avatar">{ownerInitials}</span><span><b>{ownerName}</b><small>Portfolio owner</small></span><ChevronDown aria-hidden="true" /></div><button type="button" className="admin-signout" onClick={handleSignOut}><LogOut aria-hidden="true" /> Sign out</button></div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar"><span className="admin-breadcrumb">Studio desk <span>/</span> {sections.find((section) => section.id === activeSection)?.label}</span><div className="admin-topbar__actions"><span className="admin-connected"><span /> API connected</span><Link to="/" className="admin-view-site">View site <ArrowUpRight aria-hidden="true" /></Link></div></header>
        <div className="admin-content">
          {activeSection === 'overview' && <>
            <div className="admin-page-title"><div><span className="eyebrow">YOUR PORTFOLIO / 2026</span><h1>A good day to make something.</h1><p>Here’s a quick look at what’s happening across your site.</p></div><Link className="button button--ink" to="/projects">View portfolio <ArrowUpRight aria-hidden="true" /></Link></div>
            <div className="admin-stats">
              <article><span>Published projects</span><b>{projectList.length.toString().padStart(2, '0')}</b><small><FolderKanban aria-hidden="true" /> From the projects API</small></article>
              <article><span>Journal entries</span><b>{articleList.length.toString().padStart(2, '0')}</b><small><BookOpen aria-hidden="true" /> From the journal API</small></article>
              <article><span>Messages</span><b>{messageList.length.toString().padStart(2, '0')}</b><small><Mail aria-hidden="true" /> In your inbox</small></article>
            </div>
            <section className="admin-panel"><div className="admin-panel__heading"><div><span className="eyebrow">THE LATEST</span><h2>Recent projects</h2></div><button type="button" className="admin-text-button" onClick={() => setActiveSection('projects')}>View all <ArrowUpRight aria-hidden="true" /></button></div><ProjectTable projects={projectList.slice(0, 4)} onAdd={() => { setActiveSection('projects'); setEditingProject(null); setShowProjectForm(true) }} onEdit={(project) => { setActiveSection('projects'); setEditingProject(project); setShowProjectForm(true) }} onDelete={handleDeleteProject} /></section>
            <section className="admin-panel"><div className="admin-panel__heading"><div><span className="eyebrow">INCOMING</span><h2>Recent messages</h2></div><button type="button" className="admin-text-button" onClick={() => setActiveSection('messages')}>View inbox <ArrowUpRight aria-hidden="true" /></button></div><MessageList messages={messageList.slice(0, 3)} /></section>
          </>}

          {activeSection === 'profile' && <>
            <div className="admin-page-title"><div><span className="eyebrow">YOUR STORY / PROFILE</span><h1>Public profile</h1><p>Keep the introduction, details, and places to find you up to date.</p></div><span className="admin-count">PROFILE SETTINGS</span></div>
            {formNotice && <p className="admin-inline-notice" role="status"><Check aria-hidden="true" /> {formNotice}</p>}
            <ProfileSettingsSection title="What should people know?" eyebrow="A GOOD INTRODUCTION" editing={editingProfileSection === 'basics'} onEdit={() => { setEditingProfileSection('basics'); setFormNotice('') }} onCancel={() => setEditingProfileSection(null)} onSubmit={handleSaveProfile} saving={saving} summary={[['Display name', profileData.displayName || profileData.name], ['Headline', profileData.headline], ['Location', profileData.location]]}>
              <label>Display name<input name="name" required maxLength={120} defaultValue={profileData.displayName || profileData.name || ''} /></label><label>Availability<input name="availability" maxLength={180} defaultValue={profileData.availability || ''} placeholder="Open to thoughtful collaborations" /></label><label>Headline<input name="headline" required maxLength={180} defaultValue={profileData.headline || ''} /></label><label>Short introduction<textarea name="shortBio" required rows="2" maxLength={300} defaultValue={profileData.shortBio || ''} /></label><label>Biography<textarea name="biography" rows="5" maxLength={5000} defaultValue={profileData.biography || ''} /></label><label>Location<input name="location" maxLength={160} defaultValue={profileData.location || ''} /></label>
            </ProfileSettingsSection>
            <ProfileSettingsSection title="About page details" eyebrow="LEARNING, ALWAYS" editing={editingProfileSection === 'about'} onEdit={() => { setEditingProfileSection('about'); setFormNotice('') }} onCancel={() => setEditingProfileSection(null)} onSubmit={handleSaveProfile} saving={saving} summary={[['Learning path', profileData.educationQualification], ['Institution', profileData.educationInstitution], ['Current focus', profileData.currentFocus], ['Interests', (profileData.interests || []).join(' · ')]]}>
              <label>Qualification or learning path<input name="educationQualification" maxLength={180} defaultValue={profileData.educationQualification || ''} placeholder="BSc Computer Science" /></label><label>Institution<input name="educationInstitution" maxLength={180} defaultValue={profileData.educationInstitution || ''} placeholder="Your university or learning platform" /></label><label>Education timeframe<input name="educationYear" maxLength={60} defaultValue={profileData.educationYear || ''} placeholder="2020—2024" /></label><label>Current focus<textarea name="currentFocus" rows="3" maxLength={1000} defaultValue={profileData.currentFocus || ''} placeholder="What you are building, learning, or exploring now." /></label><label>Interests, separated by commas<input name="interests" maxLength={1000} defaultValue={(profileData.interests || []).join(', ')} placeholder="Thoughtful interfaces, dependable systems" /></label>
            </ProfileSettingsSection>
            <ProfileSettingsSection title="Contact page details" eyebrow="WAYS TO GET IN TOUCH" editing={editingProfileSection === 'contact'} onEdit={() => { setEditingProfileSection('contact'); setFormNotice('') }} onCancel={() => setEditingProfileSection(null)} onSubmit={handleSaveProfile} saving={saving} summary={[['Email', profileData.contactEmail || profileData.email], ['GitHub', profileData.socialLinks?.find((link) => link.label === 'GitHub')?.url], ['LinkedIn', profileData.socialLinks?.find((link) => link.label === 'LinkedIn')?.url]]}>
              <label>Contact email<input name="contactEmail" type="email" maxLength={254} defaultValue={profileData.contactEmail || profileData.email || ''} placeholder="hello@example.com" /></label><label>GitHub URL<input name="githubUrl" type="url" maxLength={2048} defaultValue={profileData.socialLinks?.find((link) => link.label === 'GitHub')?.url || ''} placeholder="https://github.com/your-name" /></label><label>LinkedIn URL<input name="linkedinUrl" type="url" maxLength={2048} defaultValue={profileData.socialLinks?.find((link) => link.label === 'LinkedIn')?.url || ''} placeholder="https://linkedin.com/in/your-name" /></label>
            </ProfileSettingsSection>
          </>}

          {activeSection === 'technologies' && <>
            <div className="admin-page-title"><div><span className="eyebrow">YOUR TOOLKIT / CATALOG</span><h1>Technologies</h1><p>Maintain the technologies that describe your work.</p></div><button className="button button--ink" type="button" onClick={() => { setShowTechnologyForm((shown) => !shown); setFormNotice('') }}><Plus aria-hidden="true" /> Add technology</button></div>
            {formNotice && <p className="admin-inline-notice" role="status"><Check aria-hidden="true" /> {formNotice}</p>}
            {showTechnologyForm && <form className="admin-project-form" onSubmit={handleCreateTechnology}><div className="admin-project-form__top"><div><span className="eyebrow">EXPAND YOUR TOOLKIT</span><h2>Add a technology.</h2></div><button type="button" className="admin-close-form" aria-label="Close technology form" onClick={() => setShowTechnologyForm(false)}>×</button></div><label>Name<input name="name" required maxLength={100} placeholder="React" /></label><label>Category<input name="category" required maxLength={100} placeholder="Frontend" /></label><label>Icon name <span className="optional-label">OPTIONAL</span><input name="iconName" maxLength={120} placeholder="react" /></label><label>Description <span className="optional-label">OPTIONAL</span><textarea name="description" rows="3" maxLength={500} placeholder="A short description of how you use it." /></label><label>Display order<input name="sortOrder" type="number" defaultValue="0" /></label><button className="button button--ink" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add technology'} <ArrowUpRight aria-hidden="true" /></button></form>}
            <section className="admin-panel admin-panel--standalone"><div className="admin-panel__heading"><div><span className="eyebrow">AVAILABLE LABELS</span><h2>Technology catalog</h2></div><span className="admin-count">{technologyList.length} labels</span></div><div className="admin-tech-list">{technologyList.map((technology) => { const name = typeof technology === 'string' ? technology : technology.name; return <span className="tag" key={technology.id || name}>{name}{technology.id && <button className="admin-tag-remove" type="button" onClick={() => handleDeleteTechnology(technology)} disabled={saving} aria-label={`Remove ${name}`}>×</button>}</span> })}{!technologyList.length && <p className="admin-empty">Add technology names to begin your catalog.</p>}</div></section>
          </>}

          {activeSection === 'projects' && <>
            <div className="admin-page-title"><div><span className="eyebrow">YOUR WORK / CONTENT</span><h1>Projects</h1><p>Keep your selected work clear, current, and easy to explore.</p></div><button className="button button--ink" type="button" onClick={() => { setEditingProject(null); setShowProjectForm((shown) => !shown); setFormNotice('') }}><Plus aria-hidden="true" /> New project</button></div>
            {formNotice && <p className="admin-inline-notice" role="status"><Check aria-hidden="true" /> {formNotice}</p>}
            {showProjectForm && <form className="admin-project-form" onSubmit={handleSaveProject}><div className="admin-project-form__top"><div><span className="eyebrow">{editingProject ? 'REFINE THE DETAILS' : 'A NEW IDEA'}</span><h2>{editingProject ? 'Update this project.' : 'Start a project entry.'}</h2></div><button type="button" className="admin-close-form" aria-label="Close project form" onClick={() => { setShowProjectForm(false); setEditingProject(null) }}>×</button></div><label>Project title<input name="title" required maxLength={120} defaultValue={editingProject?.title || ''} placeholder="A name worth remembering" /></label><label>Category<input name="category" required maxLength={100} defaultValue={editingProject?.category || ''} placeholder="Product, experiment, community…" /></label><label>Short summary<textarea name="summary" rows="3" required maxLength={300} defaultValue={editingProject?.summary || ''} placeholder="What was the question or useful idea?" /></label><label>Preview image URL<input name="imageUrl" type="url" maxLength={2048} defaultValue={editingProject?.imageUrl || ''} placeholder="https://images.example.com/project.webp" /></label><label>Technologies<select name="technologyIds" multiple defaultValue={(editingProject?.technologies || []).map((technology) => typeof technology === 'string' ? technologyList.find((item) => item.name === technology)?.id : technology.id).filter(Boolean)}>{technologyList.map((technology) => <option key={technology.id} value={technology.id}>{technology.name}</option>)}</select><span className="form-field__hint">Hold Ctrl or Cmd to select more than one.</span></label><label>Project outcome<textarea name="goal" rows="3" maxLength={1000} defaultValue={editingProject?.outcome || ''} placeholder="What changed or became better?" /></label><label>Publication status<select name="status" defaultValue={String(editingProject?.status || 'draft').toLowerCase()}><option value="draft">Draft</option><option value="published">Published</option></select></label><label className="admin-checkbox"><input name="featured" type="checkbox" defaultChecked={Boolean(editingProject?.featured)} /> Feature this project on the homepage</label><button className="button button--ink" type="submit" disabled={saving}>{saving ? 'Saving…' : editingProject ? 'Update project' : 'Save project'} <ArrowUpRight aria-hidden="true" /></button></form>}
            <section className="admin-panel"><div className="admin-panel__heading"><div><span className="eyebrow">CONTENT LIBRARY</span><h2>All projects</h2></div><span className="admin-count">{projectList.length} entries</span></div><ProjectTable projects={projectList} onAdd={() => { setEditingProject(null); setShowProjectForm(true) }} onEdit={(project) => { setEditingProject(project); setShowProjectForm(true); setFormNotice('') }} onDelete={handleDeleteProject} /></section>
          </>}

          {activeSection === 'articles' && <>
            <div className="admin-page-title"><div><span className="eyebrow">YOUR WRITING / CONTENT</span><h1>Journal</h1><p>Publish notes from the work, questions, and ideas you want to keep.</p></div><button className="button button--ink" type="button" onClick={() => { setShowArticleForm((shown) => !shown); setFormNotice('') }}><FilePlus2 aria-hidden="true" /> New entry</button></div>
            {formNotice && <p className="admin-inline-notice" role="status"><Check aria-hidden="true" /> {formNotice}</p>}
            {showArticleForm && <form className="admin-project-form" onSubmit={handleCreateArticle}><div className="admin-project-form__top"><div><span className="eyebrow">A NOTE WORTH KEEPING</span><h2>Start a journal entry.</h2></div><button type="button" className="admin-close-form" aria-label="Close journal form" onClick={() => setShowArticleForm(false)}>×</button></div><label>Title<input name="title" required maxLength={180} placeholder="A useful question, a small discovery…" /></label><label>Short excerpt<textarea name="excerpt" rows="3" required maxLength={500} placeholder="What is this note about?" /></label><label>Article content<textarea name="content" rows="9" required maxLength={30000} placeholder="Write the full note. Markdown is supported by the connected API." /></label><label>Publication status<select name="status" defaultValue="draft"><option value="draft">Save as draft</option><option value="published">Publish now</option></select></label><button className="button button--ink" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save entry'} <ArrowUpRight aria-hidden="true" /></button></form>}
            <section className="admin-panel admin-panel--standalone"><div className="admin-panel__heading"><div><span className="eyebrow">PUBLISHED WRITING</span><h2>Journal entries</h2></div><span className="admin-count">{articleList.length} published</span></div><div className="admin-record-list">{articleList.map((article) => <article key={article.id || article.slug}><span className="admin-record-icon"><BookOpen aria-hidden="true" /></span><div><b>{article.title}</b><small>{article.date || article.publishedAt || 'Published'} · {article.status || 'Published'}</small></div><ArrowDownLeft aria-hidden="true" /></article>)}{!articleList.length && <p className="admin-empty">Your next note can start here.</p>}</div></section>
          </>}

          {activeSection === 'messages' && <section className="admin-panel admin-panel--standalone"><div className="admin-panel__heading"><div><span className="eyebrow">INCOMING / YOUR INBOX</span><h1>Messages</h1></div><span className="admin-count">{messageList.length} notes</span></div><MessageList messages={messageList} /></section>}
        </div>
      </section>
    </main>
  )
}

function ProjectTable({ projects, onAdd, onEdit, onDelete }) {
  if (!projects.length) return <div className="admin-empty-state"><FolderKanban aria-hidden="true" /><h3>A little space for what&apos;s next.</h3><p>Add a project to begin your collection.</p><button className="admin-text-button" type="button" onClick={onAdd}>Add a project <Plus aria-hidden="true" /></button></div>

  return <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PROJECT</th><th>CATEGORY</th><th>STATUS</th><th>YEAR</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{projects.map((project) => <tr key={project.id || project.slug}><td><span className="admin-project-thumb" aria-hidden="true">{project.title?.charAt(0) || 'P'}</span><span><b>{project.title}</b><small>{project.slug}</small></span></td><td>{project.category || '—'}</td><td><span className={`admin-status${String(project.status || 'published').toLowerCase() === 'published' ? ' is-live' : ''}`}>{project.status || 'Published'}</span></td><td>{project.year || '—'}</td><td className="admin-table__actions"><button className="admin-table-action" type="button" onClick={() => onEdit(project)} aria-label={`Edit ${project.title}`}><Pencil aria-hidden="true" />Edit</button><button className="admin-table-action admin-table-action--danger" type="button" onClick={() => onDelete(project)} aria-label={`Delete ${project.title}`}><Trash2 aria-hidden="true" />Delete</button></td></tr>)}</tbody></table></div>
}

function MessageList({ messages }) {
  if (!messages.length) return <div className="admin-empty-state admin-empty-state--small"><Mail aria-hidden="true" /><h3>Nothing waiting for a reply.</h3><p>New notes from your contact form will show up here.</p></div>
  return <div className="admin-record-list">{messages.map((message) => <article key={message.id || message.senderEmail}><span className="admin-record-icon"><Mail aria-hidden="true" /></span><div><b>{message.senderName || 'New message'} <span>— {message.subject || 'Hello'}</span></b><small>{message.senderEmail} · {message.submittedAt || 'Recently received'}</small></div><ArrowUpRight aria-hidden="true" /></article>)}</div>
}

function ProfileSettingsSection({ title, eyebrow, editing, onEdit, onCancel, onSubmit, saving, summary, children }) {
  return (
    <section className="admin-panel admin-profile-section">
      <div className="admin-panel__heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{editing ? <button className="admin-text-button" type="button" onClick={onCancel}>Cancel</button> : <button className="admin-text-button" type="button" onClick={onEdit}><Pencil aria-hidden="true" /> Edit</button>}</div>
      {editing ? <form className="admin-project-form admin-profile-form" onSubmit={onSubmit}>{children}<button className="button button--ink" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'} <ArrowUpRight aria-hidden="true" /></button></form> : <dl className="admin-profile-summary">{summary.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}{!summary.some(([, value]) => value) && <p className="admin-empty">No details added yet.</p>}</dl>}
    </section>
  )
}
