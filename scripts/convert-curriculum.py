"""Convert private SQL Server course CSV extracts to a JSON array for an isolated import.
Usage: python scripts/convert-curriculum.py PRIVATE_DIRECTORY > private/rows.json
Do not store the exports, output, or grading keys in git or public/.
"""
import csv, json, sys, re, uuid, math
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, quote
from collections import defaultdict

class Plain(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.parts, self.links = [], []
        self.feed(raw)
        self.close()
        self.text = re.sub(r'\n\s*\n+', '\n', ''.join(self.parts)).strip()

    def handle_data(self, text):
        self.parts.append(text.replace('\xa0',' '))

    def handle_starttag(self, tag, attrs):
        if tag in ('br','p','li','h3','h4','div'):
            self.parts.append('\n')
        if tag not in ('iframe','video','a','source'):
            return
        href = dict(attrs).get('src') or dict(attrs).get('href') or ''
        p = urlsplit(href)
        if p.scheme == 'https' and p.netloc in ('drive.google.com','docs.google.com','www.canva.com','assets.cdn.filesafe.space') and not re.search(r'[\s\\]',href):
            self.links.append(urlunsplit(('https',p.netloc,p.path,'','')))

def read(name):
    with (Path(sys.argv[1]) / (name+'.csv')).open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))

def uid(kind, key):
    return str(uuid.uuid5(uuid.NAMESPACE_URL,'https://arabiclightacademy.com/'+kind+'/'+str(int(key))))

out = []
def add(kind,key,title,status,**props):
    row=dict(id=uid(kind,key), kind=kind, sourceId=int(key), title=title.strip(), status=status, **props)
    if not row['title']:
        raise ValueError((kind,key,'empty title'))
    out.append(row)
    return row

def join(*parts):
    return '\n'.join(dict.fromkeys(s.strip() for s in parts if s.strip()))

detail = {x['Id']:x for x in read('details')}
content = {x['LessonId']:x for x in read('content')}
goals = defaultdict(list)
for row in read('goals'):
    goals[row['CourseId'],row['Kind']].append(Plain(row['Text']).text)
questions = defaultdict(list)
keys = defaultdict(list)
incomplete = set()
for x in read('quiz'):
    qid = x['QuizId']
    opts = json.loads(x['Choices'])
    correct = [i for i,a in enumerate(opts) if a.get('correct')]
    if len(correct)!=1 or x['MediaRequired']!='0' or any(a['media'] for a in opts):
        raise ValueError(('Review question',x['QuestionId']))
    prompt = Plain(x['QuestionText']).text
    options = [Plain(a['label']).text for a in opts]
    if not prompt or not all(options):
        incomplete.add(qid)
        continue
    questions[qid].append(dict(prompt=prompt, options=options))
    keys[qid].append(correct[0])

courses, modules, lessons = {}, {}, {}
for x in read('outline'):
    cid,mid,lid,qid = [x[k+'Id'] for k in ('Course','Module','Lesson','Quiz')]
    if cid not in courses:
        d=detail[cid]
        title=x['CourseTitle']
        level=re.search(r'Level (One|Two|Three|Four|\d+)',title)
        courses[cid]=add('course',cid,title,'Draft',units=[], mode='Self-paced',
            language=x['Language'], audience=Plain(x['Audience']).text,
            program='Qur’an & Tajweed' if 'Tajweed' in title else 'Arabic Language',
            level=level[0] if level else '', body=join(Plain(x['Summary']).text,Plain(d['Description']).text),
            goals=join(*goals[cid,'goals'],*goals[cid,'outcomes'],Plain(d['LearningObjectives']).text),
            requirements=join(*goals[cid,'requirements'],Plain(d['Prerequisites']).text))
    c=courses[cid]
    if not mid:
        continue
    if mid not in modules:
        modules[mid]=len(c['units'])
        c['units'].append(x['ModuleTitle'].strip())
    if not lid:
        continue
    if lid not in lessons:
        item=content[lid]
        html=Plain(item['Content'])
        path=item['RelativePath']
        mode='Text'
        url=''
        if path.startswith('/uploads/') and '..' not in path and path.lower().endswith(('.pdf','.pptx')):
            url='https://arabiclightacademy.com'+quote(path,safe='/%')
            mode='PDF' if path.lower().endswith('.pdf') else 'Link'
        elif html.links:
            url=html.links[0]
            mode='Link'
        elif x['LessonType']!='11':
            mode='Video' if x['LessonType']=='1' else 'Link'
        body=join(Plain(item['Description']).text,html.text,*html.links[1:])
        visible=x['LessonPublished']==x['ModulePublished']=='1' and mode=='Text' and body
        lessons[lid]=add('lesson',lid,x['LessonTitle'],'Published' if visible else 'Draft',
            course=c['id'],unitIndex=modules[mid],position=len(lessons),mode=mode,url=url,body=body,
            minutes=math.ceil(int(x['Seconds'] or 0)/60),required=x['Required']=='1')
    if qid:
        lesson=lessons[lid]
        quiz=add('quiz',qid,x['QuizTitle'],'Draft',course=c['id'],ref=lesson['id'],questions=questions[qid],needsReview=qid in incomplete or not questions[qid])
        if questions[qid]:
            add('quiz-key',qid,quiz['title'],'Private',course=c['id'],ref=quiz['id'],correct=keys[qid])
            if x['LessonType']=='5':
                lesson.update(mode='Text',body=join(lesson['body'],quiz['title']))
if len(set(r['id'] for r in out))!=len(out) or set(content)!=set(lessons):
    raise ValueError('Duplicate or missing records')
json.dump(out,sys.stdout,ensure_ascii=False,separators=(',',':'))
