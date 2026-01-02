from pydantic import BaseModel, Field
from typing import List, Optional

class PersonalInfo(BaseModel):
    name: str = Field(..., description="Full name")
    email: Optional[str] = Field(None, description="Email address")
    phone: Optional[str] = Field(None, description="Phone number")
    location: str = Field(..., description="City and state, e.g., San Francisco, CA")
    linkedin_url: Optional[str] = Field(None, description="URL of LinkedIn profile")
    github_url: Optional[str] = Field(None, description="URL of GitHub profile")

class Experience(BaseModel):
    company: str = Field(..., description="Company name")
    position: Optional[str] = Field(None, description="Job title")
    start_date: str = Field(..., description="Start date of employment")
    end_date: str = Field(..., description="End date of employment (or 'Present')")
    responsibilities: List[str] = Field(..., description="List of key responsibilities and accomplishments")
    location: Optional[str] = Field(None, description="Job location")

class Project(BaseModel):
    name: str = Field(..., description="The name of the project.")
    description: Optional[str] = Field(None, description="A detailed description of the project, including your role and contributions.")
    technologies: Optional[List[str]] = Field(None, description="A list of key technologies, frameworks, or libraries used in the project.")

class Education(BaseModel):
    institution: str = Field(..., description="Name of the university or institution")
    degree: str = Field(..., description="Degree obtained")
    start_date: Optional[str] = Field(None, description="Start date of education")
    end_date: Optional[str] = Field(None, description="End date of education or graduation date")

class Skills(BaseModel):
    technical: List[str] = Field(..., description="List of technical skills")
    soft: List[str] = Field(..., description="List of soft skills")

class AdditionalInfo(BaseModel):
    certifications: Optional[List[str]] = Field(None, description="List of certifications")
    awards: Optional[List[str]] = Field(None, description="List of awards and honors")
    publications: Optional[List[str]] = Field(None, description="List of publications")
    languages: Optional[List[str]] = Field(None, description="List of languages with proficiency")
    interests: Optional[List[str]] = Field(None, description="List of interests/hobbies")
    custom_sections: Optional[List[dict]] = Field(None, description="Custom sections")

class ResumeSchema(BaseModel):
    personal_info: PersonalInfo = Field(..., alias='personal_info')
    summary: Optional[str] = Field(None, description="Brief professional summary")
    experience: List[Experience] = Field(..., description="List of professional experiences")
    projects: List[Project] = Field(..., description="List of projects")
    education: List[Education] = Field(..., description="List of educational qualifications")
    skills: Skills = Field(..., description="Technical and soft skills")
    additional: Optional[AdditionalInfo] = Field(None, description="Additional information") 