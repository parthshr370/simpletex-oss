"use client";

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PlusCircle, Trash2, Loader2, Download, User, Briefcase, GraduationCap, Star, Code, X, FileText, Upload, Edit3, ArrowRight, Sparkles, Zap, ArrowLeft, AlertCircle, MessageSquare } from 'lucide-react';
import { PersonalInfo, Experience, Project, Education, Skills, AdditionalInfo, ResumeSchema } from './types';
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BlueprintSection } from "@/components/ui/blueprint-section";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { popularSkills } from "@/lib/skills";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from 'next/navigation';
import { PDFViewerSimple } from "@/components/pdf-viewer-simple";
import { config } from '@/lib/config';
import { AuthGuard } from '@/components/auth-guard';
import { UserMenu } from '@/components/user-menu';
import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { SimpleTexLogo } from '@/components/simple-tex-logo';
import { useIsMobile } from '@/hooks/use-mobile';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { track } from '@vercel/analytics';

const initialData = {
    personalInfo: {
        name: 'Johnathan Doe',
        email: 'john.doe@email.com',
        phone: '123-456-7890',
        location: 'San Francisco, CA',
        linkedin_url: 'https://linkedin.com/in/johndoe',
        github_url: 'https://github.com/johndoe',
    },
    summary: "Results-oriented Full-Stack Developer with 5+ years of experience...",
    experience: [
        {
            company: 'Tech Solutions Inc.',
            position: 'Senior Software Engineer',
            start_date: 'Jan 2020',
            end_date: 'Present',
            responsibilities: [
                'Led a team of 5 developers in creating a new e-commerce platform.',
                'Designed and implemented RESTful APIs for the customer management module.',
                'Improved application performance by 30% by optimizing database queries.'
            ]
        },
    ],
    projects: [
        {
            name: 'Portfolio Website',
            description: 'A personal portfolio website to showcase my projects and skills.',
            technologies: ['React', 'TypeScript', 'TailwindCSS']
        },
    ],
    education: [
        {
            institution: 'University of California, Berkeley',
            degree: 'B.S. in Computer Science',
            start_date: '2013',
            end_date: '2017'
        }
    ],
    skills: {
        technical: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'Python', 'SQL', 'Docker'],
        soft: ['Team Leadership', 'Problem Solving', 'Communication', 'Agile Methodologies']
    }
};

const sections = [
    { id: 'personal', label: 'Personal Info', icon: User },
    { id: 'experience', label: 'Experience', icon: Briefcase },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'projects', label: 'Projects', icon: Code },
    { id: 'skills', label: 'Skills', icon: Star },
    { id: 'instructions', label: 'Instructions', icon: MessageSquare },
    { id: 'additional', label: 'Additional', icon: FileText },
];

const ListItemWrapper = ({ children, onRemove }: { children: React.ReactNode, onRemove: () => void }) => (
    <div className="relative p-4 bg-background border-2 border-foreground shadow-sm space-y-3">
        {children}
        <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={onRemove}>
            <Trash2 className="h-4 w-4" />
        </Button>
    </div>
);

const StyledIcon = ({ icon: Icon, className }: { icon: React.ElementType, className?: string }) => (
    <div className={cn("bg-primary/10 p-3 rounded-lg w-14 h-14 flex items-center justify-center mb-4 border-2 border-primary/20", className)}>
        <Icon className="h-8 w-8 text-primary" />
    </div>
);

enum Stage {
    Choice,
    Form,
    Markdown,
    Result
}

const pageVariants = {
    initial: {
        opacity: 0,
        y: 20,
    },
    in: {
        opacity: 1,
        y: 0,
    },
    out: {
        opacity: 0,
        y: -20,
    },
}

const pageTransition = {
    type: "tween",
    ease: "anticipate",
    duration: 0.5,
}

const FloatingNav = ({ stage, setStage }: { stage: Stage, setStage: (stage: Stage) => void }) => {
    return (
        <header className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md sm:max-w-6xl px-4">
            <div className="bg-card/60 backdrop-blur-md border-2 border-foreground px-4 sm:px-6 py-3 shadow-lg rounded-xl">
                <div className="flex items-center justify-between">
                    <Link href="/" className="hidden sm:flex items-center space-x-2.5 group">
                        <SimpleTexLogo className="text-lg" />
                    </Link>
                    <div className="flex items-center justify-center sm:justify-between w-full">
                        <div className="flex items-center space-x-1 sm:space-x-2">
                            <button
                                onClick={() => setStage(Stage.Choice)}
                                className={`text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 sm:px-3 py-1 border rounded-md ${stage === Stage.Choice || stage === Stage.Form ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground cursor-pointer hover:bg-muted"}`}
                            >
                                <span className="hidden sm:inline">Input</span>
                                <span className="sm:hidden">1</span>
                            </button>
                            <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground shrink-0" />
                            <button
                                disabled={stage < Stage.Markdown}
                                onClick={() => setStage(Stage.Markdown)}
                                className={`text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 sm:px-3 py-1 border rounded-md ${stage === Stage.Markdown ? "border-primary text-primary bg-primary/10" : stage < Stage.Markdown ? "border-border text-muted-foreground/50 cursor-not-allowed" : "border-border text-muted-foreground cursor-pointer hover:bg-muted"}`}
                            >
                                <span className="hidden sm:inline">Markdown</span>
                                <span className="sm:hidden">2</span>
                            </button>
                            <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground shrink-0" />
                            <button
                                disabled={stage < Stage.Result}
                                onClick={() => { /* This button is for display, action is handled elsewhere */ }}
                                className={`text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 sm:px-3 py-1 border rounded-md ${stage === Stage.Result ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground/50 cursor-not-allowed"}`}
                            >
                                <span className="hidden sm:inline">Generate</span>
                                <span className="sm:hidden">3</span>
                            </button>
                        </div>
                        <div className="hidden sm:block">
                        <Suspense fallback={null}>
                            <UserMenu />
                        </Suspense>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    )
}

function IndexPage() {
    const [stage, setStage] = useState<Stage>(Stage.Choice);
    const [activeTab, setActiveTab] = useState('pdf');
    const [personalInfo, setPersonalInfo] = useState<PersonalInfo>(initialData.personalInfo);
    const [summary, setSummary] = useState<string>(initialData.summary);
    const [experience, setExperience] = useState<Experience[]>(initialData.experience);
    const [projects, setProjects] = useState<Project[]>(initialData.projects);
    const [education, setEducation] = useState<Education[]>(initialData.education);
    const [skills, setSkills] = useState<Skills>(initialData.skills);
    const [additional, setAdditional] = useState<AdditionalInfo>({
        certifications: [],
        awards: [],
        publications: [],
        languages: [],
        interests: []
    });
    const [customInstructions, setCustomInstructions] = useState<string>("");
    const [isLoading, setIsLoading] = useState(false);
    const [markdownContent, setMarkdownContent] = useState<string>("");
    const [finalResults, setFinalResults] = useState<{ latex_str: string, pdf_b64: string } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [formSection, setFormSection] = useState<string>('personal');
    const [customSkill, setCustomSkill] = useState("");
    const [fileName, setFileName] = useState<string | null>(null);
    const [enhancementMode, setEnhancementMode] = useState<boolean>(true);
    const [enhancedData, setEnhancedData] = useState<any>(null);
    const [selectedTemplate, setSelectedTemplate] = useState<string>('jakes_resume');
    const [customTemplate, setCustomTemplate] = useState<string>("");
    const isMobile = useIsMobile();

    const searchParams = useSearchParams();
    const templateParam = searchParams.get('template');

    useEffect(() => {
        const template = searchParams.get('template');
        if (template) {
            setSelectedTemplate(template);
            // If it's a custom template, load it from localStorage
            if (template === "byot" && typeof window !== 'undefined') {
                const savedTemplate = localStorage.getItem("customTemplate");
                if (savedTemplate) {
                    setCustomTemplate(savedTemplate);
                }
            }
        }
    }, [searchParams]);

    const handleListChange = <T,>(list: T[], setList: (list: T[]) => void, index: number, field: keyof T, value: any) => {
        const newList = [...list];
        newList[index][field] = value;
        setList(newList);
    };

    const addListItem = <T,>(list: T[], setList: (list: T[]) => void, newItem: T) => {
        setList([...list, newItem]);
    };

    const removeListItem = <T,>(list: T[], setList: (list: T[]) => void, index: number) => {
        setList(list.filter((_, i) => i !== index));
    };

    const handleAddSkill = (skill: string) => {
        if (skill) {
            if (skills.technical.includes(skill)) {
                // If skill is already selected, remove it
                setSkills({ ...skills, technical: skills.technical.filter(s => s !== skill) });
            } else {
                // If skill is not selected, add it
            setSkills({ ...skills, technical: [...skills.technical, skill] });
            }
        }
    };

    const handleRemoveSkill = (skillToRemove: string) => {
        setSkills({ ...skills, technical: skills.technical.filter(skill => skill !== skillToRemove) });
    };

    const handleAddCustomSkill = () => {
        if (customSkill) {
            handleAddSkill(customSkill);
            setCustomSkill("");
        }
    };

    const handleGenerateMarkdown = async () => {
        setIsLoading(true);
        setError(null);
        const resumeData: ResumeSchema = { 
            personal_info: personalInfo, 
            summary, 
            experience, 
            projects, 
            skills, 
            education,
            additional: additional,
            custom_instructions: customInstructions
        };

        try {
            // Always use the /api/parse-and-enhance endpoint
                const formData = new FormData();
                formData.append('resume_data_json', JSON.stringify(resumeData));
            formData.append('enhance', enhancementMode.toString());
                
                const response = await fetch(`${config.api.baseUrl}${config.api.endpoints.parseAndEnhance}`, { 
                    method: 'POST', 
                    body: formData 
                });
                
                if (!response.ok) {
                    const err = await response.json();
                    throw new Error(err.detail || 'An unknown error occurred');
                }
                
                const data = await response.json();
                setEnhancedData(JSON.parse(data.enhanced_json));
                setMarkdownContent(data.markdown_str);
            setStage(Stage.Markdown);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateLatex = async () => {
        setIsLoading(true);
        setError(null);
        
        // Track resume generation attempt
        track('resume-generation-started', {
            template: selectedTemplate,
            method: activeTab === 'form' ? 'form' : 'upload',
            hasCustomTemplate: selectedTemplate === 'byot'
        });
        
        try {
            const formData = new FormData();
            formData.append('markdown_str', markdownContent);
            formData.append('enhanced_data_json', JSON.stringify(enhancedData || {}));
            
            if (!selectedTemplate) {
                throw new Error("Template not selected. Please choose a template.");
            }

            if (selectedTemplate === "byot") {
                if (!customTemplate) {
                    throw new Error("Custom template not found. Please upload your template.");
                }
                formData.append('template_name', 'byot');
                formData.append('custom_template_str', customTemplate);
            } else {
                formData.append('template_name', selectedTemplate);
            }

            const response = await fetch(`${config.api.baseUrl}${config.api.endpoints.generateLatex}`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const err = await response.json().catch(() => null); // Gracefully handle non-JSON responses
                let errorMessage = 'An unknown error occurred';
                if (err && err.detail) {
                    errorMessage = err.detail.message || (typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail));
                }
                throw new Error(errorMessage);
            }

            const data = await response.json();
            
            if (!data.pdf_b64) {
                throw new Error("PDF content is empty. Compilation likely failed.");
            }

            setFinalResults({
                latex_str: data.latex_str,
                pdf_b64: data.pdf_b64
            });
            setStage(Stage.Result);
            
            // Track successful generation
            track('resume-generation-success', {
                template: selectedTemplate,
                method: activeTab === 'form' ? 'form' : 'upload'
            });
        } catch (e: any) {
            setError(e.message);
            
            // Track generation error
            track('resume-generation-error', {
                template: selectedTemplate,
                method: activeTab === 'form' ? 'form' : 'upload',
                error: e.message
            });
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleDownload = (content: string, fileName: string, contentType: string, isBase64 = false) => {
        const blob = isBase64 
            ? new Blob([Uint8Array.from(atob(content), c => c.charCodeAt(0))], { type: contentType })
            : new Blob([content], { type: contentType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleDownloadMarkdown = () => {
        handleDownload(markdownContent, "resume.md", "text/markdown");
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && file.type === 'application/pdf') {
                setFileName(file.name);
            setIsLoading(true);
            setError(null);
            
            // Track PDF upload
            track('pdf-upload-started', {
                fileSize: file.size,
                enhancementEnabled: enhancementMode
            });
            
            try {
                const formData = new FormData();
                formData.append('file', file);
                formData.append('enhance', enhancementMode.toString());
                
                const parseResponse = await fetch(`${config.api.baseUrl}${config.api.endpoints.parseAndEnhance}`, {
                    method: 'POST',
                    body: formData
                });
                
                if (!parseResponse.ok) {
                    const err = await parseResponse.json();
                    throw new Error(err.detail || 'Failed to parse PDF');
                }
                
                const parseResult = await parseResponse.json();
                setEnhancedData(JSON.parse(parseResult.enhanced_json));
                setMarkdownContent(parseResult.markdown_str);
                setStage(Stage.Markdown);
            } catch (err: any) {
                setError(err.message);
                console.error('PDF processing error:', err);
            } finally {
                setIsLoading(false);
            }
        } else {
            setError('Please upload a valid PDF file');
        }
    };

    const renderHeader = (title: string, description: string) => (
        <div className="mb-12 text-center max-w-2xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-2">{title}</h1>
            {description && (
                <p className="text-muted-foreground text-base sm:text-lg">{description}</p>
            )}
        </div>
    );

    const renderChoiceScreen = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center min-h-screen pt-28">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <h2 className="mt-6 text-2xl font-semibold">Processing your request...</h2>
                    <p className="mt-2 text-muted-foreground">The AI is working its magic. This may take a moment.</p>
                </div>
            )
        }

        return (
            <motion.div
                key="choice"
                initial="initial"
                animate="in"
                exit="out"
                variants={pageVariants}
                transition={pageTransition}
                className="flex flex-col items-center justify-center min-h-screen p-4 pt-28"
            >
                <motion.div
                    key="content"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={pageTransition}
                >
                    {renderHeader("Create Your LaTeX Resume", "Start from scratch or upload an existing PDF.")}
                    <div className="flex flex-col md:flex-row items-stretch justify-center gap-8 mt-12 w-full max-w-5xl mx-auto">
                        <BlueprintSection
                            title="Start From Scratch"
                            description="Use our guided form to build your resume step-by-step."
                            onClick={() => setStage(Stage.Form)}
                            className="flex-1 text-left hover:border-primary/80 hover:bg-muted transition-all cursor-pointer"
                        >
                            <StyledIcon icon={Edit3} />
                        </BlueprintSection>

                        <div className="flex items-center justify-center my-8">
                            <span className="px-6 py-2 text-sm font-medium text-gray-500 bg-gray-50 rounded-full border">OR</span>
                        </div>

                        <BlueprintSection
                            title="Upload PDF"
                            description="Let our AI parse your existing PDF resume to get started."
                            onClick={() => document.getElementById('pdf-upload')?.click()}
                            isFileInput
                            onFileChange={handleFileUpload}
                            className="flex-1 text-left hover:border-primary/80 hover:bg-muted transition-all cursor-pointer"
                        >
                            <StyledIcon icon={Upload} />
                        </BlueprintSection>
                    </div>
                    <div className="mt-12 w-full max-w-md mx-auto">
                        <div className="relative p-4 border-2 border-dashed rounded-lg">
                            <div className="flex items-center justify-center space-x-4">
                                <Sparkles className={`h-6 w-6 transition-colors ${enhancementMode ? 'text-destructive' : 'text-green-500'}`} />
                                <Label htmlFor="enhancement-mode" className="font-bold text-lg">AI Mode</Label>
                                <Switch
                                    id="enhancement-mode"
                                    checked={enhancementMode}
                                    onCheckedChange={setEnhancementMode}
                                    className="data-[state=checked]:bg-destructive data-[state=unchecked]:bg-green-500"
                                />
                            </div>
                            <p className="text-center text-sm text-muted-foreground mt-2">Let AI expand and professionalize your content.</p>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        );
    }

    const renderForm = () => (
        <div className="min-h-screen flex flex-col pt-28">
            {/* No internal header – global floating navbar handles branding/actions */}

            <main className="flex-1 overflow-y-auto p-4 sm:p-8">
                <div className="max-w-3xl mx-auto w-full">
                    {/* Page Heading */}
                    <h2 className="text-4xl font-bold text-center mb-2">Build Your Resume</h2>
                    <p className="text-center text-muted-foreground mb-8">Fill out the sections below. Your data is saved as you type.</p>

                    {/* AI Enhancement Card */}
                    <div className="border-2 border-foreground p-6 mb-8 shadow-sm">
                        <div className="flex items-start justify-between">
                            <div>
                                <h3 className="font-semibold text-lg mb-1 flex items-center gap-2"><Sparkles className="h-5 w-5" /> AI Enhancement Mode</h3>
                                <p className="text-sm text-muted-foreground">AI will intelligently expand your content and organize it professionally.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm">Basic</span>
                                <Switch checked={enhancementMode} onCheckedChange={setEnhancementMode} className="data-[state=checked]:bg-destructive data-[state=unchecked]:bg-green-500" />
                                <span className="text-sm">AI Enhanced</span>
                            </div>
                        </div>
                        {enhancementMode && (
                            <div className="mt-6 border-t border-border pt-4">
                                <h4 className="font-bold text-destructive mb-2 flex items-center gap-1"><Sparkles className="h-4 w-4" /> AI Enhancement includes:</h4>
                                <ul className="list-disc ml-6 space-y-1 text-sm">
                                    <li>Expands project descriptions with technical details.</li>
                                    <li>Organizes skills into intelligent, contextual categories.</li>
                                    <li>Refines experience descriptions with professional language.</li>
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Horizontal Tabs for Desktop, Select for Mobile */}
                    <div className="md:hidden mb-6">
                        <Label htmlFor="section-select" className="sr-only">Select Section</Label>
                        <Select value={formSection} onValueChange={setFormSection}>
                            <SelectTrigger id="section-select" className="w-full border-2 border-foreground shadow-sm min-h-[44px]">
                                <SelectValue placeholder="Select a section..." />
                            </SelectTrigger>
                            <SelectContent>
                                {sections.map((section) => (
                                    <SelectItem key={section.id} value={section.id}>
                                        <div className="flex items-center gap-2">
                                            <section.icon className="h-4 w-4" />
                                            {section.label}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="hidden md:block mb-6">
                        <Tabs value={formSection} onValueChange={(val: string) => setFormSection(val)} className="mb-6">
                            <div className="overflow-x-auto">
                                <TabsList className="min-w-[600px] w-full grid grid-cols-7 border-2 border-foreground">
                                    {sections.map((section) => (
                                        <TabsTrigger
                                            key={section.id}
                                            value={section.id}
                                            className="flex items-center justify-center gap-1 py-2 text-sm data-[state=active]:bg-red-600 data-[state=active]:text-white hover:bg-red-50 hover:text-red-600 transition-colors"
                                        >
                                            <section.icon className="h-4 w-4" /> {section.label}
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </div>
                        </Tabs>
                    </div>


                    {/* Section Content */}
                    <div className="space-y-10">
                        {formSection === 'personal' && (
                            <BlueprintSection title="Personal Information" description="Let's start with the basics.">
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="name">Full Name</Label>
                                            <Input id="name" value={personalInfo.name} onChange={(e) => setPersonalInfo({ ...personalInfo, name: e.target.value })} className="min-h-[44px]"/>
                                        </div>
                                        <div>
                                            <Label htmlFor="email">Email</Label>
                                            <Input id="email" type="email" value={personalInfo.email} onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })} className="min-h-[44px]"/>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="phone">Phone</Label>
                                            <Input id="phone" value={personalInfo.phone} onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })} className="min-h-[44px]"/>
                                        </div>
                                        <div>
                                            <Label htmlFor="location">Location</Label>
                                            <Input id="location" value={personalInfo.location} onChange={(e) => setPersonalInfo({ ...personalInfo, location: e.target.value })} className="min-h-[44px]"/>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="linkedin_url">LinkedIn URL</Label>
                                            <Input id="linkedin_url" value={personalInfo.linkedin_url} onChange={(e) => setPersonalInfo({ ...personalInfo, linkedin_url: e.target.value })} className="min-h-[44px]"/>
                                        </div>
                                        <div>
                                            <Label htmlFor="github_url">GitHub URL</Label>
                                            <Input id="github_url" value={personalInfo.github_url} onChange={(e) => setPersonalInfo({ ...personalInfo, github_url: e.target.value })} className="min-h-[44px]"/>
                                        </div>
                                    </div>
                                    <div>
                                        <Label htmlFor="summary">Summary</Label>
                                        <Textarea id="summary" placeholder="A brief professional summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
                                    </div>
                                </div>
                            </BlueprintSection>
                        )}

                        {formSection === 'experience' && (
                            <BlueprintSection title="Work Experience" description="Detail your professional history. Add your most recent experience first.">
                                <div className="space-y-4">
                                    {experience.map((exp, index) => (
                                        <ListItemWrapper key={index} onRemove={() => removeListItem(experience, setExperience, index)}>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="position">Position</Label>
                                                    <Input id="position" placeholder="Position" value={exp.position} onChange={(e) => handleListChange(experience, setExperience, index, 'position', e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="company">Company</Label>
                                                    <Input id="company" placeholder="Company" value={exp.company} onChange={(e) => handleListChange(experience, setExperience, index, 'company', e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="start_date">Start Date</Label>
                                                    <Input id="start_date" placeholder="Start Date" value={exp.start_date} onChange={(e) => handleListChange(experience, setExperience, index, 'start_date', e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="end_date">End Date</Label>
                                                    <Input id="end_date" placeholder="End Date" value={exp.end_date} onChange={(e) => handleListChange(experience, setExperience, index, 'end_date', e.target.value)} />
                                                </div>
                                                <div className="space-y-2 md:col-span-2">
                                                    <Label htmlFor="responsibilities">Responsibilities</Label>
                                                    <Textarea
                                                        id="responsibilities"
                                                        placeholder="Describe your responsibilities (one per line)"
                                                        value={exp.responsibilities.join('\n')}
                                                        onChange={(e) => handleListChange(experience, setExperience, index, 'responsibilities', e.target.value.split('\n'))}
                                                    />
                                                </div>
                                            </div>
                                        </ListItemWrapper>
                                    ))}
                                    <Button onClick={() => addListItem(experience, setExperience, { company: '', position: '', start_date: '', end_date: '', responsibilities: [] })} className="w-full min-h-[44px]"><PlusCircle className="mr-2 h-4 w-4" /> Add Experience</Button>
                                </div>
                            </BlueprintSection>
                        )}

                        {formSection === 'education' && (
                            <BlueprintSection title="Education" description="Add your academic qualifications.">
                                <div className="space-y-4">
                                    {education.map((edu, index) => (
                                        <ListItemWrapper key={index} onRemove={() => removeListItem(education, setEducation, index)}>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="degree">Degree</Label>
                                                    <Input id="degree" placeholder="Degree" value={edu.degree} onChange={(e) => handleListChange(education, setEducation, index, 'degree', e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="institution">Institution</Label>
                                                    <Input id="institution" placeholder="Institution" value={edu.institution} onChange={(e) => handleListChange(education, setEducation, index, 'institution', e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="start_date">Start Date</Label>
                                                    <Input id="start_date" placeholder="Start Date" value={edu.start_date} onChange={(e) => handleListChange(education, setEducation, index, 'start_date', e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="end_date">End Date</Label>
                                                    <Input id="end_date" placeholder="End Date" value={edu.end_date} onChange={(e) => handleListChange(education, setEducation, index, 'end_date', e.target.value)} />
                                                </div>
                                            </div>
                                        </ListItemWrapper>
                                    ))}
                                    <Button onClick={() => addListItem(education, setEducation, { institution: '', degree: '', start_date: '', end_date: '' })} className="w-full min-h-[44px]"><PlusCircle className="mr-2 h-4 w-4" /> Add Education</Button>
                                </div>
                            </BlueprintSection>
                        )}

                        {formSection === 'projects' && (
                            <BlueprintSection title="Projects" description="Showcase your notable projects.">
                                <div className="space-y-4">
                                    {projects.map((proj, index) => (
                                        <ListItemWrapper key={index} onRemove={() => removeListItem(projects, setProjects, index)}>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="name">Project Name</Label>
                                                    <Input id="name" placeholder="Project Name" value={proj.name} onChange={(e) => handleListChange(projects, setProjects, index, 'name', e.target.value)} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="description">Description</Label>
                                                    <Textarea id="description" placeholder="Description" value={proj.description} onChange={(e) => handleListChange(projects, setProjects, index, 'description', e.target.value)} />
                                                </div>
                                                <div className="space-y-2 md:col-span-2">
                                                    <Label htmlFor="technologies">Technologies</Label>
                                                    <Textarea id="technologies" placeholder="Technologies (comma separated)" value={proj.technologies.join(', ')} onChange={(e) => handleListChange(projects, setProjects, index, 'technologies', e.target.value.split(/,\\s*/))} />
                                                </div>
                                            </div>
                                        </ListItemWrapper>
                                    ))}
                                    <Button onClick={() => addListItem(projects, setProjects, { name: '', description: '', technologies: [] })} className="w-full min-h-[44px]"><PlusCircle className="mr-2 h-4 w-4" /> Add Project</Button>
                                </div>
                            </BlueprintSection>
                        )}

                        {formSection === 'skills' && (
                            <BlueprintSection title="Skills" description="List your technical and soft skills.">
                                <div className="space-y-8">
                                    <div>
                                        <Label className="text-lg font-medium">Technical Skills</Label>
                                        <p className="text-sm text-muted-foreground">Your selected skills will appear here. Click a skill to remove it.</p>
                                        <div className="flex flex-wrap gap-2 my-4 p-4 border-2 border-foreground min-h-[48px]">
                                            {skills.technical.length > 0 ? (
                                                skills.technical.map(skill => (
                                                    <Badge key={skill} variant="secondary" className="text-sm cursor-pointer" onClick={() => handleRemoveSkill(skill)}>
                                                        {skill}
                                                        <X className="ml-2 h-3 w-3" />
                                                    </Badge>
                                                ))
                                            ) : (
                                                <span className="text-sm text-muted-foreground">Select popular skills or add your own.</span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                placeholder="Add a custom skill"
                                                value={customSkill}
                                                onChange={(e) => setCustomSkill(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleAddCustomSkill()}
                                            />
                                            <Button onClick={handleAddCustomSkill}>Add Skill</Button>
                                        </div>
                                    </div>

                                    <div>
                                        <Label className="text-lg font-medium">Popular Skills</Label>
                                         <div className="space-y-4 mt-2">
                                            {Object.entries(popularSkills).map(([category, skillList]) => (
                                                <div key={category}>
                                                    <h4 className="font-semibold text-base text-muted-foreground mb-2">{category}</h4>
                                                    <div className="flex flex-wrap gap-2">
                                                        {skillList.map(skill => (
                                                            <Badge
                                                                key={skill}
                                                                onClick={() => handleAddSkill(skill)}
                                                                className="cursor-pointer hover:bg-primary/80 transition-colors"
                                                                variant={skills.technical.includes(skill) ? "default" : "outline"}
                                                            >
                                                                {skill}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <Label htmlFor="soft-skills" className="text-lg font-medium">Soft Skills</Label>
                                        <p className="text-sm text-muted-foreground mt-1">Enter skills separated by commas.</p>
                                        <Textarea 
                                            id="soft-skills" 
                                            value={skills.soft.join(', ')} 
                                            onChange={(e) => setSkills({ ...skills, soft: e.target.value.split(/,\s*/) })} 
                                            rows={3} 
                                            placeholder="Leadership, Communication..."
                                            className="mt-2"
                                        />
                                    </div>
                                </div>
                            </BlueprintSection>
                        )}

                        {formSection === 'instructions' && (
                            <BlueprintSection title="Custom Instructions" description="Provide specific instructions to guide the AI in creating your resume.">
                                <div className="space-y-6">
                                    <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                        <div className="flex items-start gap-3">
                                            <MessageSquare className="h-5 w-5 text-blue-600 mt-0.5" />
                                            <div>
                                                <h4 className="font-medium text-blue-900 mb-2">How to use custom instructions:</h4>
                                                <ul className="text-sm text-blue-800 space-y-1">
                                                    <li>• Specify the tone and style you want (professional, creative, technical, etc.)</li>
                                                    <li>• Highlight specific skills or experiences to emphasize</li>
                                                    <li>• Request certain sections to be expanded or condensed</li>
                                                    <li>• Mention target industries or roles you're applying for</li>
                                                    <li>• Ask for specific formatting preferences or content organization</li>
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-3">
                                        <Label htmlFor="custom-instructions" className="text-lg font-medium">Instructions for AI Enhancement</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Tell the AI how you want your resume to be enhanced. Be specific about your goals, target roles, or any particular aspects you want emphasized.
                                        </p>
                                        <Textarea
                                            id="custom-instructions"
                                            placeholder="Example: Focus on my machine learning projects and make the tone more technical. Emphasize my Python and AI skills since I'm applying for data scientist roles. Please expand my project descriptions to show quantifiable impact..."
                                            value={customInstructions}
                                            onChange={(e) => setCustomInstructions(e.target.value)}
                                            rows={8}
                                            className="text-base"
                                        />
                                    </div>
                                </div>
                            </BlueprintSection>
                        )}
                        
                        {formSection === 'additional' && (
                            <BlueprintSection title="Additional Information" description="Include any other relevant details.">
                                <div className="space-y-6">
                                    <div>
                                        <Label htmlFor="certifications">Certifications</Label>
                                        <Textarea id="certifications" placeholder="Certifications (one per line)" value={additional?.certifications?.join('\n')} onChange={(e) => setAdditional({ ...additional, certifications: e.target.value.split('\n') })} />
                                    </div>
                                    <div>
                                        <Label htmlFor="awards">Awards</Label>
                                        <Textarea id="awards" placeholder="Awards (one per line)" value={additional?.awards?.join('\n')} onChange={(e) => setAdditional({ ...additional, awards: e.target.value.split('\n') })} />
                                    </div>
                                    <div>
                                        <Label htmlFor="publications">Publications</Label>
                                        <Textarea id="publications" placeholder="Publications (one per line)" value={additional?.publications?.join('\n')} onChange={(e) => setAdditional({ ...additional, publications: e.target.value.split('\n') })} />
                                    </div>
                                    <div>
                                        <Label htmlFor="languages">Languages</Label>
                                        <Textarea id="languages" placeholder="Languages (one per line)" value={additional?.languages?.join('\n')} onChange={(e) => setAdditional({ ...additional, languages: e.target.value.split('\n') })} />
                                    </div>
                                    <div>
                                        <Label htmlFor="interests">Interests</Label>
                                        <Textarea id="interests" placeholder="Interests (one per line)" value={additional?.interests?.join('\n')} onChange={(e) => setAdditional({ ...additional, interests: e.target.value.split('\n') })} />
                                    </div>
                                </div>
                            </BlueprintSection>
                        )}
                    </div>

                    {/* Bottom generate button */}
                    <div className="mt-10 text-center">
                        <Button onClick={handleGenerateMarkdown} disabled={isLoading} className="w-full sm:w-auto px-8 py-4 text-lg font-bold shadow-md border-2 border-foreground bg-destructive text-white hover:bg-destructive/90 min-h-[52px]">
                            {isLoading ? <Loader2 className="mr-3 h-5 w-5 animate-spin" /> : <Sparkles className="mr-3 h-5 w-5" />} {enhancementMode ? 'Enhance & Preview' : 'Preview Resume'}
                        </Button>
                    </div>
                </div>
            </main>

            {/* footer */}
            <footer className="text-center py-8 text-xs text-muted-foreground border-t-2 border-border">
                © 2025 Simple T<sub className="uppercase text-[0.6em] -bottom-[0.1em] relative">E</sub>X Resume Builder. All rights reserved.
            </footer>
        </div>
    );

    const renderMarkdownEditor = () => (
        <motion.div
            key="markdown"
            initial="initial"
            animate="in"
            exit="out"
            variants={pageVariants}
            transition={pageTransition}
            className="flex flex-col items-center justify-center min-h-screen p-4 pt-28"
        >
            <div className="w-full max-w-4xl mx-auto">
            {renderHeader("Review Your Resume", "Edit the generated Markdown or go back to the form.")}

                {isMobile ? (
                            <Textarea
                                value={markdownContent}
                                onChange={(e) => setMarkdownContent(e.target.value)}
                        className="w-full h-[50vh] min-h-[400px] p-4 border rounded-md bg-background font-mono text-sm"
                        placeholder="Your resume in Markdown will appear here..."
                    />
                ) : (
                    <ResizablePanelGroup direction="horizontal" className="w-full h-[70vh] min-h-[600px] border-2 border-foreground rounded-lg shadow-inner">
                        <ResizablePanel defaultSize={40} minSize={30}>
                            <div className="p-4 h-full overflow-y-auto">
                                <h3 className="text-lg font-bold mb-2">Markdown Editor</h3>
                                <Textarea
                                    value={markdownContent}
                                    onChange={(e) => setMarkdownContent(e.target.value)}
                                    className="w-full h-full resize-none border-0 focus:ring-0 p-0 bg-transparent"
                                    placeholder="Your resume in Markdown will appear here..."
                            />
                        </div>
                    </ResizablePanel>
                        <ResizableHandle withHandle />
                        <ResizablePanel defaultSize={60} minSize={40}>
                            <div className="p-4 h-full overflow-y-auto bg-zinc-900 text-white">
                                <h3 className="text-lg font-bold mb-2 text-white">Live Preview</h3>
                                <div className="prose prose-sm prose-invert max-w-none [&_h1]:text-white [&_h2]:text-white [&_h3]:text-white [&_h4]:text-white [&_h5]:text-white [&_h6]:text-white [&_p]:text-gray-200 [&_li]:text-gray-200 [&_strong]:text-white [&_em]:text-gray-300">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {markdownContent}
                                </ReactMarkdown>
                            </div>
                        </div>
                    </ResizablePanel>
                </ResizablePanelGroup>
                )}

                <div className="mt-8 flex flex-col sm:flex-row gap-4 w-full justify-center">
                    <Button variant="outline" onClick={() => setStage(Stage.Form)} className="w-full sm:w-auto">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Form
                    </Button>
                    <Button onClick={handleDownloadMarkdown} variant="secondary" className="w-full sm:w-auto">
                        <Download className="mr-2 h-4 w-4" /> Download Markdown
                    </Button>
                    <Button onClick={handleGenerateLatex} disabled={isLoading} className="w-full sm:w-auto bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Zap className="mr-2 h-4 w-4" />}
                        Generate LaTeX
                    </Button>
                </div>
            </div>
        </motion.div>
    );

    const renderResultContent = () => {
        if (error) {
            return (
                <motion.div key="result-error" initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition}>
                    <div className="flex flex-col items-center justify-center h-full p-8">
                        <div className="text-center max-w-md">
                            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                            <h3 className="text-lg font-semibold mb-2">Error Generating PDF</h3>
                            <p className="text-muted-foreground mb-4">{error}</p>
                            <Button variant="outline" onClick={() => setStage(Stage.Markdown)}>
                                Back to Editor
                            </Button>
                        </div>
                    </div>
                </motion.div>
            );
        }
        
        if (!finalResults) {
            return (
                <motion.div key="result-loading" initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition}>
                    <div className="flex flex-col items-center justify-center h-full">
                        <Loader2 className="mx-auto h-12 w-12 animate-spin" />
                        <p className="mt-4 text-muted-foreground">Loading results...</p>
                    </div>
                </motion.div>
            );
        }
        return (
            <motion.div key="result" initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition} className="flex flex-col h-full bg-background pt-28">
                {renderHeader("Your Resume is Ready", "Download the generated PDF or LaTeX source.")}

                <div className="flex-grow p-2 sm:p-4 md:p-6 lg:p-8 overflow-hidden">
                <Card className="h-full flex flex-col border-2 border-foreground">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-grow flex flex-col">
                        <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-b-2 border-foreground gap-4">
                            <Button variant="outline" onClick={() => setStage(Stage.Markdown)} className="shadow-sm border-2 border-foreground min-h-[44px]">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Editor
                            </Button>
                            <TabsList className="border-2 border-foreground">
                                <TabsTrigger value="pdf">PDF Preview</TabsTrigger>
                                <TabsTrigger value="latex">LaTeX Code</TabsTrigger>
                            </TabsList>
                            <div className="flex items-center gap-2">
                                <Button onClick={() => handleDownload(finalResults.latex_str, 'resume.tex', 'text/plain')} variant="secondary" className="shadow-sm border-2 border-foreground min-h-[44px]">
                                    <Download className="mr-2 h-4 w-4" />
                                    <span className="hidden sm:inline">LaTeX</span>
                                </Button>
                                <Button onClick={() => handleDownload(finalResults.pdf_b64, 'resume.pdf', 'application/pdf', true)} className="shadow-sm border-2 border-foreground bg-black text-white hover:bg-black/80 min-h-[44px]">
                                    <Download className="mr-2 h-4 w-4" />
                                    PDF
                                </Button>
                            </div>
                        </div>

                        <TabsContent value="pdf" className="flex-grow overflow-hidden">
                            <div className="h-full">
                                {finalResults?.pdf_b64 ? (
                                    isMobile ? (
                                        <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                                            <FileText className="h-12 w-12 text-primary mb-4" />
                                            <h3 className="text-lg font-semibold mb-2">PDF Preview not available on mobile</h3>
                                            <p className="text-muted-foreground mb-4">Download the PDF to view it on your device.</p>
                                            <Button onClick={() => handleDownload(finalResults.pdf_b64, 'resume.pdf', 'application/pdf', true)} className="min-h-[44px]">
                                                <Download className="mr-2 h-4 w-4" />
                                                Download PDF
                                            </Button>
                                        </div>
                                    ) : (
                                        <PDFViewerSimple pdfData={finalResults.pdf_b64} className="h-full" />
                                    )
                                ) : (
                                    <div className="flex items-center justify-center h-full">
                                        <div className="text-center">
                                            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
                                            <p className="text-muted-foreground">Preparing PDF preview...</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </TabsContent>
                        <TabsContent value="latex" className="flex-grow">
                            <div className="h-full overflow-y-auto bg-[#2D2D2D] p-6">
                                <pre className="text-sm text-white whitespace-pre-wrap font-mono">{finalResults.latex_str}</pre>
                            </div>
                        </TabsContent>
                    </Tabs>
                </Card>
                </div>
            </motion.div>
        );
    };

    const renderContent = () => {
                return (
            <AnimatePresence mode="wait">
                {stage === Stage.Choice && renderChoiceScreen()}
                {stage === Stage.Form && renderForm()}
                {stage === Stage.Markdown && renderMarkdownEditor()}
                {stage === Stage.Result && renderResultContent()}
            </AnimatePresence>
        );
        }

    return (
        <AuthGuard>
            <div className="relative min-h-screen w-full bg-background text-foreground font-sans antialiased overflow-x-hidden">
                <FloatingNav stage={stage} setStage={setStage} />
                <main className="pt-20">

                    {error && (
                        <div className="fixed bottom-4 right-4 max-w-sm w-full bg-destructive text-destructive-foreground p-4 rounded-lg shadow-lg z-50 flex items-start gap-4">
                            <AlertCircle className="h-6 w-6 mt-1" />
                            <div className="flex-1">
                                <h4 className="font-bold">An Error Occurred</h4>
                                <p className="text-sm">{error}</p>
                            </div>
                            <button onClick={() => setError(null)} className="p-1 rounded-full hover:bg-destructive/80"><X className="h-4 w-4" /></button>
                        </div>
                    )}
                    {renderContent()}
                </main>
            </div>
        </AuthGuard>
    );
}

export default function BuilderPageWithSuspense() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <IndexPage />
        </Suspense>
    );
}
