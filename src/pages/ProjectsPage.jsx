import { useMemo, useState } from 'react'
import { ArrowDown, SlidersHorizontal } from 'lucide-react'
import { PageIntro, ProjectCard, SourceNote } from '../components/PortfolioUI'
import { EmptyState } from '../components/LoadingState'
import { normalizeCollection, projects } from '../data/portfolio'
import { usePortfolioData } from '../hooks/usePortfolioData'

export default function ProjectsPage() {
  const [activeCategory, setActiveCategory] = useState('')
  const [activeTechnology, setActiveTechnology] = useState('')
  const filterPath = useMemo(() => {
    const query = new URLSearchParams()
    if (activeCategory) query.set('category', activeCategory)
    if (activeTechnology) query.set('technologyId', activeTechnology)
    const search = query.toString()
    return search ? `/projects?${search}` : '/projects'
  }, [activeCategory, activeTechnology])
  const { data, error } = usePortfolioData(filterPath, projects)
  const { data: categoryData } = usePortfolioData('/project-categories', [])
  const { data: technologyData } = usePortfolioData('/technologies', [])
  const projectList = normalizeCollection(data)
  const categories = Array.isArray(categoryData) && categoryData.length
    ? categoryData
    : [...new Set(projects.map((project) => project.category).filter(Boolean))]
  const technologies = normalizeCollection(technologyData)
  const visibleProjects = error
    ? projectList.filter((project) => (!activeCategory || project.category === activeCategory) && (!activeTechnology || project.technologies?.some((technology) => technology.id === activeTechnology)))
    : projectList

  return (
    <main id="main-content" className="page-wrap inner-page projects-page">
      <PageIntro eyebrow="Selected work · 2023—26" title={<>A collection of<br /><em>curiosity, made visible.</em></>} description="A few projects, experiments and useful questions turned into things you can click on. Sample projects are used here until your own work is ready." />
      <div className="projects-toolbar">
        <div className="projects-toolbar__label"><SlidersHorizontal aria-hidden="true" /><span>Browse by kind</span></div>
        <div className="filter-list" role="group" aria-label="Filter projects by category">
          <button className={`filter-chip${!activeCategory ? ' is-active' : ''}`} type="button" aria-pressed={!activeCategory} onClick={() => setActiveCategory('')}>All work</button>
          {categories.map((category) => (
            <button className={`filter-chip${activeCategory === category ? ' is-active' : ''}`} type="button" key={category} aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>
              {category}
            </button>
          ))}
        </div>
        <label className="projects-technology-filter"><span>Technology</span>
          <select aria-label="Filter projects by technology" value={activeTechnology} onChange={(event) => setActiveTechnology(event.target.value)}>
            <option value="">All technologies</option>
            {technologies.map((technology) => <option key={technology.id} value={technology.id}>{technology.name}</option>)}
          </select>
        </label>
        <span className="projects-count">{visibleProjects.length.toString().padStart(2, '0')} PROJECTS</span>
      </div>
      {visibleProjects.length ? (
        <div className="project-grid project-grid--listing">
          {visibleProjects.map((project, index) => <ProjectCard key={project.id || project.slug} project={project} index={index} />)}
        </div>
      ) : (
        <EmptyState title="Nothing in this corner yet." detail="Try another filter, or check back after the next experiment." />
      )}
      <div className="projects-footnote"><ArrowDown aria-hidden="true" /><span>Each project is a snapshot of a question, a process, and what I learned along the way.</span></div>
    </main>
  )
}
