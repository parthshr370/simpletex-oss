"use client"

import Image from 'next/image'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Upload, Edit3, Code, Zap, ArrowRight, Eye, Plus, ExternalLink, X, Twitter, Linkedin, Github } from "lucide-react"
import Link from "next/link"
import { UserMenu } from "@/components/user-menu"
import { useSession, signIn } from "next-auth/react"
import { useState, useEffect } from "react";
import { SimpleTexLogo } from "@/components/simple-tex-logo"

export default function LandingPage() {
  const { data: session } = useSession()
  const [selectedTemplate, setSelectedTemplate] = useState("jakes_resume");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [customTemplate, setCustomTemplate] = useState("");
  const [customTemplateSet, setCustomTemplateSet] = useState(false);
  const [selectedPresetTemplate, setSelectedPresetTemplate] = useState("BYOT (Bring Your Own Template)");
  
  // Debug analytics tracking
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.log('📊 Analytics should be tracking this page view');
      console.log('Current URL:', window.location.href);
      console.log('Page path:', window.location.pathname);
    }
  }, []);

  const templates = [
    {
      name: "Jake's Resume",
      slug: "jakes_resume",
      description: "A clean, modern design perfect for tech professionals and developers.",
      image: "/jakes-resume.png",
      link: "/jakes-resume",
      pro: false,
      popular: true,
      type: "preset"
    },
    {
      name: "Bring Your Own Template",
      slug: "byot",
      description: "Upload your custom LaTeX template for complete design control. Perfect for academic CVs, unique layouts, or matching company branding. Ensure your template supports multi-page content.",
      image: "/placeholder.svg",
      link: "/byot",
      pro: false,
      popular: false,
      type: "custom"
    },
  ]

  const presetTemplates = [
    {
      name: "BYOT (Bring Your Own Template)",
      description: "Start with an empty template - write your own LaTeX code from scratch",
      link: "",
      code: "",
      isByot: true
    },
    {
      name: "Simple Professional Resume",
      description: "Clean, simple resume template using standard LaTeX packages",
      link: "https://www.overleaf.com/latex/templates/simple-resume-template/",
      code: `\\documentclass[11pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[margin=1in]{geometry}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{hyperref}

\\titleformat{\\section}{\\large\\bfseries\\uppercase}{}{0em}{}[\\titlerule]
\\titlespacing{\\section}{0pt}{10pt}{5pt}

\\setlist[itemize]{leftmargin=*,noitemsep,topsep=0pt}

\\begin{document}

\\begin{center}
    \\textbf{\\LARGE John Doe} \\\\
    \\vspace{5pt}
    123 Main Street, City, State 12345 \\\\
    \\href{mailto:john.doe@email.com}{john.doe@email.com} | (555) 123-4567
\\end{center}

\\section{Professional Experience}
\\textbf{Software Engineer} \\hfill \\textbf{2020 - Present} \\\\
\\textit{Tech Company, City, State}
\\begin{itemize}
    \\item Developed and maintained web applications using modern frameworks
    \\item Collaborated with cross-functional teams to deliver high-quality software
    \\item Implemented automated testing and deployment processes
\\end{itemize}

\\section{Education}
\\textbf{Bachelor of Science in Computer Science} \\hfill \\textbf{2016 - 2020} \\\\
\\textit{University Name, City, State}

\\section{Skills}
\\begin{itemize}
    \\item Programming Languages: Python, JavaScript, Java, C++
    \\item Web Technologies: React, Node.js, HTML/CSS
    \\item Databases: PostgreSQL, MongoDB
    \\item Tools: Git, Docker, AWS
\\end{itemize}

\\end{document}`,
      isByot: false
    },
    {
      name: "Ethan's Résumé Template",
      description: "A concise and clean resume template with a focus on experience and skills.",
      link: "https://www.overleaf.com/latex/templates/ethans-resume-template/kwmtbntyvhhr",
      code: `%------------------------
% Ethan\'s Résumé Template
% Author: necusjz
% License: CC-BY-4.0
%------------------------
\\documentclass[letterpaper,11pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}
\\usepackage{fontawesome5}
\\usepackage{ragged2e}
\\usepackage{etoolbox}
\\usepackage{tikz}
\\input{glyphtounicode}

% font options
\\usepackage{newpxtext}
\\linespread{1.05}  % palladio needs more leading (space between lines)
\\usepackage[T1]{fontenc}

\\pagestyle{fancy}
\\fancyhf{}  % clear all header and footer fields
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

% adjust margins
\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\evensidemargin}{-0.5in}
\\addtolength{\\textwidth}{1in}
\\addtolength{\\topmargin}{-.5in}
\\addtolength{\\textheight}{1.0in}

\\urlstyle{same}

\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}
\\setlength{\\footskip}{5pt}

% sections formatting
\\titleformat{\\section}{
  \\vspace{-2pt}\\scshape\\raggedright\\large
}{}{0em}{}[\\color{black}\\titlerule\\vspace{-5pt}]

% ensure that generate pdf is machine readable/ATS parsable
\\pdfgentounicode=1

% custom commands
\\newcommand{\\cvitem}[1]{
  \\item\\small{
    {#1\\vspace{-2pt}}
  }
}

\\newcommand{\\cvheading}[4]{
  \\vspace{-2pt}\\item
    \\begin{tabular*}{\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & #2 \\\\ 
      \\small#3 & \\small #4 \\\\ 
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\cvheadingstart}{\\begin{itemize}[leftmargin=0in, label={}]}
\\newcommand{\\cvheadingend}{\\end{itemize}}
\\newcommand{\\cvitemstart}{\\begin{itemize}[label=\\textopenbullet]}
\\newcommand{\\cvitemend}{\\end{itemize}\\vspace{-5pt}}

\\newcommand{\\cvskill}[2]{
  \\textcolor{black}{\\textbf{#1}}\\hfill
  \\foreach \\x in {1,...,5}{\%
    \\space{\\ifnumgreater{\\x}{#2}{\\color{black!80!white!20}}{\\color{black}}\\faSquare}}\\par
  \\vspace{-2pt}
}

\\renewcommand\\labelitemii{\\$\\vcenter{\\hbox{\\footnotesize\\$\\bullet\\$}}\\$}\n\n\\begin{document}

% contact information
\\begin{center}
  \\textbf{\\LARGE\\scshape Ethan Yang} \\\\ 
  \\vspace{1pt}\\small
  \\href{mailto:}{Email}
  \\$\ \\diamond\ \\$ 
  Phone
  \\$\ \\diamond\ \\$ 
  \\href{https://github.com/}{GitHub}
  \\$\ \\diamond\ \\$ 
  \\href{https://www.linkedin.com/}{LinkedIn}
\\end{center}

\\section{Professional Experience}
\\cvheadingstart
  \\cvheading
    {Company}{City, State}
    {Title}{09/2021 - Present}
  \\cvitemstart
    \\cvitem{Description}
    \\cvitem{Description}
    \\cvitem{Description}
    \\cvitem{Description}
  \\cvitemend

  \\cvheading
    {Company}{City, State}
    {Title}{06/2019 - 09/2021}
  \\cvitemstart
    \\cvitem{Description}
    \\cvitem{Description}
  \\cvitemend

  \\cvheading
    {Company}{City, State}
    {Title}{12/2018 - 06/2019}
  \\cvitemstart
    \\cvitem{Description}
  \\cvitemend
\\cvheadingend

\\section{Education}
\\cvheadingstart
  \\cvheading
    {School}{City, State}
    {Degree, Field}{09/2016 - 11/2018}
  \\cvheading
    {School}{City, State}
    {Degree, Field}{09/2010 - 07/2014}
\\cvheadingend

\\section{Technical Skills}
\\cvskill{Skill}{4}
\\cvskill{Skill}{3}
\\cvskill{Skill}{3}
\\cvskill{Skill}{2}
\\vspace{-5pt}

\\section{Misc.}
\\cvheadingstart
\\item
\\cvitemstart
  \\cvitem{Licenses \\& certifications}
  \\cvitem{Volunteering}
  \\cvitem{\\href{https://arxiv.org/}{Publications}}
  \\cvitem{\\href{https://patents.google.com/}{Patents}}
\\cvitemend
\\cvheadingend

\\end{document}`,
      isByot: false
    },
  ];

  const handlePresetTemplateSelect = (templateName: string) => {
    if (selectedPresetTemplate === templateName) {
      // If clicking on the already selected template, deselect it
      setSelectedPresetTemplate("");
      setCustomTemplate("");
    } else {
      // If clicking on a different template, select it
      const template = presetTemplates.find(t => t.name === templateName);
      if (template) {
        if (template.isByot) {
          // For BYOT option, clear the template
          setCustomTemplate("");
        } else {
          // For preset templates, load the code
          setCustomTemplate(template.code);
        }
        setSelectedPresetTemplate(templateName);
      }
    }
  };

  const handleClearTemplate = () => {
    setSelectedPresetTemplate("");
    setCustomTemplate("");
  };

  const handleCustomTemplateSubmit = () => {
    if (customTemplate.trim()) {
      setCustomTemplateSet(true);
      setSelectedTemplate("byot");
      setIsDialogOpen(false);
      // Store custom template in localStorage for the builder page
      if (typeof window !== 'undefined') {
        localStorage.setItem("customTemplate", customTemplate);
      }
    }
  }

  const features = [
    {
      icon: <Code className="h-10 w-10" />,
      title: (
        <>
          <span className="font-serif not-italic">T<sub className="uppercase text-[0.8em] -bottom-[0.1em] relative">E</sub>X</span> Output
        </>
      ),
      description: "Generate professional, pixel-perfect LaTeX code.",
    },
    {
      icon: <Upload className="h-10 w-10" />,
      title: "PDF Upload",
      description: "Convert your existing PDF resume to editable LaTeX.",
    },
    {
      icon: <Edit3 className="h-10 w-10" />,
      title: "Easy Form Builder",
      description: "Fill out simple forms to create your entire resume.",
    },
    {
      icon: <Zap className="h-10 w-10" />,
      title: "Instant Preview",
      description: "See a real-time preview of your resume as you type.",
    },
  ]

  return (
    <div className="min-h-screen bg-background text-foreground font-sans antialiased">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b-2 border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center space-x-2.5 group" aria-label="Homepage">
            <SimpleTexLogo className="text-2xl" />
          </Link>

          <nav className="hidden md:flex items-center space-x-8">
            {["Templates", "Features", "How it Works"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(" ", "-")}`}
                className="text-base font-bold text-foreground hover:text-primary transition-colors"
                aria-label={`Scroll to ${item}`}
              >
                {item}
              </a>
            ))}
          </nav>

          <div className="flex items-center space-x-3">
            {session ? (
              <UserMenu />
            ) : (
              <Button
                size="sm"
                variant="destructive"
                aria-label="Sign In"
                onClick={() => signIn('google', { callbackUrl: '/builder' })}
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="h-screen min-h-[700px] flex items-center justify-center p-4 md:p-8 -mt-16">
          <div
            className="relative z-10 w-full h-[85vh] min-h-[600px] bg-cover bg-center text-center flex flex-col justify-center shadow-lg"
            style={{ backgroundImage: "url('/gradii-1920x1080.png')" }}
          >
            <div className="absolute inset-0 bg-black/60" />
            <div className="relative z-10 p-4 sm:p-12 md:p-20">
              <h2 className="text-5xl sm:text-6xl md:text-8xl font-black text-white mb-6">
                <SimpleTexLogo className="text-white group-hover:text-white" />
              </h2>
              <p className="text-xl sm:text-2xl text-gray-200 mb-12 max-w-4xl mx-auto font-medium">
                The simplest way to create a professional resume with LaTeX.
              </p>
              <div className="flex flex-col sm:flex-row gap-6 justify-center">
                <Button
                  size="lg"
                  aria-label="Get Started"
                  onClick={() => document.getElementById("templates")?.scrollIntoView({ behavior: "smooth" })}
                >
                  <span className="flex items-center">
                    Get Started <ArrowRight className="ml-2 h-6 w-6" />
                  </span>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-transparent text-white border-2 border-white hover:bg-white hover:text-black"
                  aria-label="Learn More"
                  onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })}
                >
                  Learn More
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Templates Section */}
        <section id="templates" className="py-16 sm:py-20 bg-muted">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h3 className="text-4xl sm:text-5xl font-black text-foreground mb-4">Choose Your Template</h3>
              <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
                Professionally designed and battle-tested resume templates, crafted for impact and readability.
              </p>
            </div>
            <div className="container mx-auto">
              <div className="flex justify-center">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl">
                  {templates.map((template) => (
                    template.type === "custom" ? (
                      <Dialog key={template.name} open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                          <Card
                            className={`bg-card border-2 p-0 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 hover:scale-102 flex flex-col overflow-hidden group cursor-pointer ${selectedTemplate === template.slug ? 'border-primary' : 'border-border'}`}
                            aria-label={`Template card for ${template.name}`}
                          >
                            <CardHeader className="p-0 relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5">
                              <div className="w-full h-full flex items-center justify-center">
                                <div className="bg-primary/10 p-8 rounded-full border-2 border-primary/30 border-dashed">
                                  <Plus className="h-12 w-12 text-primary" />
                                </div>
                              </div>
                              {customTemplateSet && (
                                <Badge className="absolute top-3 right-3 text-xs font-black px-2 py-1 shadow-md border-2 border-border" variant="secondary">
                                  Custom Set
                                </Badge>
                              )}
                            </CardHeader>
                            <CardContent className="p-4 flex-grow flex flex-col">
                              <CardTitle className="text-xl font-black text-foreground mb-2">{template.name}</CardTitle>
                              <CardDescription className="text-sm text-muted-foreground mb-3 flex-grow font-medium">
                                {template.description}
                              </CardDescription>
                            </CardContent>
                          </Card>
                        </DialogTrigger>
                        <DialogContent className="max-w-[90vw] sm:max-w-[700px] lg:max-w-[800px] max-h-[90vh] overflow-y-auto border-0">
                          <DialogHeader>
                            <DialogTitle>
                              {customTemplateSet ? "Edit Your Custom LaTeX Template" : "Upload Your Custom LaTeX Template"}
                            </DialogTitle>
                            <DialogDescription>
                              Paste your custom LaTeX template code below. The system will use this template to generate your resume. 
                              Make sure it's a complete LaTeX document with proper structure.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                              <Label htmlFor="preset-select">Quick Start Templates</Label>
                              <div className="flex gap-2">
                                <Select value={selectedPresetTemplate} onValueChange={handlePresetTemplateSelect}>
                                  <SelectTrigger className="justify-between flex-1">
                                    {selectedPresetTemplate ? (
                                      <span className="font-medium">{selectedPresetTemplate}</span>
                                    ) : (
                                      <span className="text-muted-foreground">Choose a preset template or write your own</span>
                                    )}
                                  </SelectTrigger>
                                  <SelectContent>
                                    {presetTemplates.map((template) => (
                                      <SelectItem key={template.name} value={template.name} className="py-3 cursor-pointer">
                                        <div className="flex flex-col w-full">
                                          <span className="font-medium">{template.name}</span>
                                          <span className="text-sm text-muted-foreground opacity-100">{template.description}</span>
                                        </div>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                {selectedPresetTemplate && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleClearTemplate}
                                    className="px-3"
                                    title="Clear selection"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                              {selectedPresetTemplate && !presetTemplates.find(t => t.name === selectedPresetTemplate)?.isByot && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <span>View original template:</span>
                                  <a 
                                    href={presetTemplates.find(t => t.name === selectedPresetTemplate)?.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:text-destructive underline font-medium transition-colors inline-flex items-center gap-1"
                                  >
                                    Overleaf Template <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              )}
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="template">LaTeX Template Code</Label>
                              <Textarea
                                id="template"
                                placeholder="Select a preset template above or paste your custom LaTeX template code here..."
                                value={customTemplate}
                                onChange={(e) => setCustomTemplate(e.target.value)}
                                className="min-h-[300px] font-mono text-sm"
                              />
                            </div>
                            <div className="mt-4 p-4 bg-muted border border-dashed rounded-lg text-sm">
                              <h4 className="font-bold mb-2 text-destructive">Template Guidelines:</h4>
                              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                                <li>• Browse quality templates at <a href="https://www.overleaf.com/gallery/tagged/cv" target="_blank" rel="noopener noreferrer" className="text-primary hover:text-destructive underline font-medium transition-colors">Overleaf CV Gallery</a></li>
                                <li>• Include all necessary LaTeX packages</li>
                                <li>• Use proper document structure with \documentclass and \begin{'{'}document{'}'}</li>
                                <li>• Our system will inject your resume content into the template</li>
                                <li>• Test your template locally before using it here</li>
                              </ul>
                            </div>
                          </div>
                          <div className="flex justify-between">
                            <div>
                              {customTemplateSet && (
                                                              <Button 
                                variant="outline" 
                                onClick={() => {
                                  setCustomTemplate("");
                                  setCustomTemplateSet(false);
                                  setSelectedTemplate("jakes_resume");
                                  setSelectedPresetTemplate("");
                                  localStorage.removeItem("customTemplate");
                                }}
                              >
                                Clear Template
                              </Button>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                Cancel
                              </Button>
                              <Button onClick={handleCustomTemplateSubmit} disabled={!customTemplate.trim()}>
                                {customTemplateSet ? "Update Template" : "Use This Template"}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    ) : (
                      <Card
                        key={template.name}
                        className={`bg-card border-2 p-0 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 hover:scale-102 flex flex-col overflow-hidden group cursor-pointer ${selectedTemplate === template.slug ? 'border-primary' : 'border-border'}`}
                        onClick={() => setSelectedTemplate(template.slug)}
                        aria-label={`Template card for ${template.name}`}
                      >
                                                    <CardHeader className="p-0 relative aspect-[3/4] overflow-hidden">
                          <img
                            src={template.image || "/placeholder.svg"}
                            alt={`${template.name} template preview`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {template.popular && (
                            <Badge className="absolute top-3 right-3 text-xs font-black px-2 py-1 shadow-md border-2 border-border" variant="secondary">
                              Popular
                            </Badge>
                          )}
                        </CardHeader>
                        <CardContent className="p-4 flex-grow flex flex-col">
                          <CardTitle className="text-xl font-black text-foreground mb-2">{template.name}</CardTitle>
                          <CardDescription className="text-sm text-muted-foreground mb-3 flex-grow font-medium">
                            {template.description}
                          </CardDescription>
                        </CardContent>
                      </Card>
                    )
                  ))}
                </div>
              </div>
            </div>

            {/* Unified Proceed Button */}
            <div className="mt-12 text-center">
                <Link href={`/builder?template=${selectedTemplate}`} passHref>
                    <Button
                      size="lg"
                      className="text-lg"
                      aria-label={`Proceed with ${selectedTemplate.replace(/_/g, " ")}`}
                      disabled={selectedTemplate === "byot" && !customTemplateSet}
                    >
                      <span className="flex items-center">
                        Proceed with {selectedTemplate === "byot" ? "Custom Template" : selectedTemplate.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        <ArrowRight className="ml-3 h-6 w-6" />
                      </span>
                    </Button>
                </Link>
                <p className="text-muted-foreground mt-4 text-sm font-medium">
                  {selectedTemplate === "byot" && !customTemplateSet 
                    ? "Please upload your custom template to proceed." 
                    : "Select a template above to get started."
                  }
                </p>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-24 sm:py-32 bg-muted border-y-2 border-border">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h3 className="text-5xl sm:text-6xl font-black text-foreground mb-4">
                Why Choose <SimpleTexLogo className="text-foreground group-hover:text-foreground" />?
              </h3>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto font-medium">
                We combine professional typesetting with modern convenience to give you the best of both worlds.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
              {features.map((feature, index) => (
                <Card
                  key={index}
                  className="bg-card border-2 border-border p-8 text-center shadow-md hover:shadow-xl transition-all hover:-translate-y-2"
                  aria-label={typeof feature.title === 'string' ? feature.title : 'Feature'}
                >
                  <div className="inline-block p-4 bg-accent text-accent-foreground mb-5 border-2 border-border shadow-sm">
                    {feature.icon}
                  </div>
                  <h4 className="text-2xl font-black text-foreground mb-3">{feature.title}</h4>
                  <p className="text-muted-foreground font-medium">{feature.description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-24 sm:py-32 bg-background">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h3 className="text-5xl sm:text-6xl font-black text-foreground mb-4">How It Works</h3>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto font-medium">
                Four simple steps to your perfect, professional <SimpleTexLogo className="text-muted-foreground group-hover:text-muted-foreground" /> resume.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
              {[
                { title: "Select Template", description: "Choose a template that fits your style and industry." },
                { title: "Choose Method", description: "Fill a guided form or upload an existing PDF." },
                { title: "Input Information", description: "Provide your details or let our AI extract them for you." },
                { title: "Generate & Download", description: "Get your professional LaTeX code and compiled PDF." },
              ].map((step, index) => (
                <Card
                  key={index}
                  className="bg-card border-2 border-border p-8 text-center shadow-md"
                  aria-label={`Step ${index + 1}: ${step.title}`}
                >
                  <div className="bg-primary text-primary-foreground h-16 w-16 flex items-center justify-center font-black text-3xl border-2 border-border mx-auto mb-6 shadow-sm">
                    {index + 1}
                  </div>
                  <h4 className="text-2xl font-black text-foreground mb-3">{step.title}</h4>
                  <p className="text-muted-foreground font-medium">{step.description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 sm:py-32 bg-accent">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h3 className="text-5xl sm:text-6xl font-black text-accent-foreground mb-6">
              Ready to Build Your Perfect Resume?
            </h3>
            <p className="text-xl text-accent-foreground/90 mb-12 max-w-3xl mx-auto font-medium">
              Join thousands of professionals who trust <SimpleTexLogo className="text-accent-foreground/90 group-hover:text-accent-foreground/90" /> for their career needs.
            </p>
            <Button
              size="lg"
              variant="destructive"
              className="text-lg"
              aria-label="Choose Your Template"
              onClick={() => document.getElementById("templates")?.scrollIntoView({ behavior: "smooth" })}
            >
              <span className="flex items-center">
                Choose Your Template <ArrowRight className="ml-3 h-7 w-7" />
              </span>
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-border py-12 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex flex-col items-center md:items-start space-y-3">
              <Link href="/" className="flex items-center space-x-3 group">
                <SimpleTexLogo className="text-2xl" />
              </Link>
              {/* Built with CAMEL-AI */}
              <div className="flex items-center gap-3">
                <span className="font-serif text-xl font-bold text-muted-foreground">Built with</span>
                <a
                  href="https://www.camel-ai.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <img src="/camel_logo.png" alt="CAMEL-AI" className="h-7 w-auto hover:opacity-80 transition-opacity" />
                </a>
              </div>
            </div>
            <div className="flex flex-col items-center md:items-end space-y-2">
              <div className="flex items-center space-x-4">
                <span className="text-base font-bold text-muted-foreground">
                  Built by <a href="https://github.com/parthshr370/simpletex" target="_blank" rel="noopener noreferrer" className="hover:text-primary">SimpleTex Team</a>
                </p>
              </div>
              <div className="flex gap-4">
                <a href="https://github.com/parthshr370/simpletex" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                  <Github className="h-5 w-5 text-muted-foreground hover:text-primary transition-colors" />
                </a>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-base font-bold text-muted-foreground">
                  and <a href="https://github.com/parthshr370/simpletex/graphs/contributors" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Contributors</a>
                </span>
                <a href="https://github.com/parthshr370/simpletex/graphs/contributors" target="_blank" rel="noopener noreferrer" aria-label="Contributors">
                  <Github className="h-5 w-5 text-muted-foreground hover:text-primary" />
                </a>
              </div>
            </div>
          </div>
          <div className="text-center text-muted-foreground mt-10 text-base font-medium">
            &copy; {new Date().getFullYear()} <SimpleTexLogo className="text-base" />. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
