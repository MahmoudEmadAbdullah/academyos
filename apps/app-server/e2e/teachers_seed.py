"""Seed a test tutoring center.
Usage: python3 e2e/teachers_seed.py setup|show|cleanup"""
import datetime
import json
import os
import sys
import time

from lib import host_of, must, q, staff_token, student_id, student_token

STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.teachers-seed.json')


def iso(days=0, hours=0):
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=days, hours=hours)).isoformat()


def setup():
    if os.path.exists(STATE):
        sys.exit(f'فيه بيانات قديمة في {STATE} — شغّل cleanup الأول')

    token = staff_token()
    sub = f'e2e-center-{int(time.time()) % 10**6}'
    host = host_of(sub)
    must('mutation($i: ApiCreatePlatformInput!){ createPlatform(input:$i){ success } }',
         {'i': {'name': 'سنتر الاختبار', 'subdomain': sub}}, token)
    a = lambda query, variables=None: must(query, variables, token, sub)
    state = {'platform': sub, 'host': host, 'instructors': {}, 'courses': {}, 'groups': {}, 'students': {}}

    def save():
        with open(STATE, 'w', encoding='utf-8') as f:
            json.dump(state, f, ensure_ascii=False, indent=2)

    save()

    teachers = {
        'phy3': ('أ. كريم حسن', 'فيزياء — الصف الثالث الثانوي'),
        'math3': ('أ. هبة سعيد', 'رياضيات — الصف الثالث الثانوي'),
        'phy1': ('أ. سامي فؤاد', 'فيزياء — الصف الأول الثانوي'),
        'phy2': ('أ. منى عبد الرحمن', 'فيزياء — الصف الثاني الثانوي'),
    }
    for key, (name, title) in teachers.items():
        instructor = a('mutation($i: ApiSaveInstructorInput!){ saveInstructor(input:$i){ instructor { _id } } }',
                       {'i': {'name': name, 'title': 'مدرّس'}})['saveInstructor']['instructor']
        state['instructors'][key] = instructor['_id']
        data, error = q('mutation($i: ApiCreateCourseInput!){ createCourse(input:$i){ course { _id slug } } }',
                        {'i': {'title': title, 'instructor': instructor['_id']}}, token, sub)
        if error:
            if key in ('phy1', 'phy2'):
                print(f'⚠️  {title}: اتخطّى — {error}')
                continue
            raise AssertionError(error)
        course = data['createCourse']['course']
        a('mutation($i: ApiUpdateCourseInput!){ updateCourse(input:$i){ success } }',
          {'i': {'course': course['_id'], 'access': 'PAID'}})
        lessons = []
        for n in (1, 2):
            out = a('mutation($i: ApiCreateLessonInput!){ createLesson(input:$i){ lessons { _id title } } }',
                    {'i': {'course': course['_id'], 'title': f'الدرس {n}', 'kind': 'TEXT'}})['createLesson']
            lesson = next(l['_id'] for l in out['lessons'] if l['title'] == f'الدرس {n}')
            a('mutation($i: ApiUpdateLessonInput!){ updateLesson(input:$i){ success } }',
              {'i': {'lesson': lesson, 'body': f'محتوى الدرس {n} — {title}'}})
            lessons.append(lesson)
        a('mutation($c: ID!){ publishCourse(course:$c, publish:true){ success } }', {'c': course['_id']})
        state['courses'][key] = {**course, 'lessons': lessons}
        save()

    groups = {'phy3-a': ('فيزياء ٣ — مجموعة أ', 'phy3'), 'phy3-b': ('فيزياء ٣ — مجموعة ب', 'phy3'),
              'phy1-a': ('فيزياء ١ — مجموعة أ', 'phy1'), 'math3-a': ('رياضيات ٣ — مجموعة أ', 'math3')}
    for key, (name, course) in groups.items():
        if course not in state['courses']:
            continue
        a('mutation($i: ApiSaveStudentGroupInput!){ saveStudentGroup(input:$i){ success } }', {'i': {'name': name}})
        group = next(g['_id'] for g in a('query{ studentGroups { groups { _id name } } }')['studentGroups']['groups']
                     if g['name'] == name)
        a('mutation($i: ApiGrantAccessInput!){ grantAccess(input:$i){ entitlement { _id } } }',
          {'i': {'group': group, 'scope': 'COURSE', 'course': state['courses'][course]['_id'], 'endsAt': iso(120)}})
        state['groups'][key] = group
    save()

    students = {
        's1': ('01011110001', ['phy3-a', 'math3-a'], None),
        's2': ('01011110002', ['phy3-a'], {'name': 'وليّ أمر s2', 'phone': '01022220002', 'email': 'e2e-center-parent2@example.com'}),
        's3': ('01011110003', ['phy3-b'], {'name': 'وليّ أمر s3', 'phone': '01022220003'}),
        's4': ('01011110004', ['phy1-a' if 'phy1' in state['courses'] else 'phy3-b'], {'name': 'وليّ أمر s2 و s4', 'phone': '01022220002'}),
        's5': ('01011110005', ['phy3-a'], None),
        's6': ('01011110006', [], None),
    }
    for key, (phone, member_of, guardian) in students.items():
        email = f'e2e-center-{key}@example.com'
        student = student_token(host, phone=phone, email=email)
        account = student_id(host, student)
        for group in member_of:
            a('mutation($i: ApiSetGroupMembersInput!){ setGroupMembers(input:$i){ affected } }',
              {'i': {'group': state['groups'][group], 'students': [account], 'member': True}})
        if guardian:
            a('mutation($i: ApiSaveStudentGuardianInput!){ saveStudentGuardian(input:$i){ success } }',
              {'i': {'platformAccount': account, **guardian, 'consent': True}})
        state['students'][key] = {'email': email, 'phone': phone, 'account': account, 'groups': member_of}
        save()

    a('mutation($i: ApiSetStudentStatusInput!){ setStudentStatus(input:$i){ success } }',
      {'i': {'student': state['students']['s5']['account'], 'status': 'SUSPENDED'}})

    sessions = [
        {'title': 'فيزياء ٣ — مجموعة أ', 'group': state['groups']['phy3-a'], 'course': state['courses']['phy3']['_id'],
         'mode': 'IN_PERSON', 'place': 'فرع المعادي — قاعة ١'},
        {'title': 'فيزياء ٣ — مجموعة ب', 'group': state['groups']['phy3-b'], 'course': state['courses']['phy3']['_id'],
         'mode': 'ONLINE', 'url': 'https://meet.example.com/e2e-center'},
    ]
    for session in sessions:
        a('mutation($i: ApiSaveClassSessionInput!){ saveClassSession(input:$i){ count } }',
          {'i': {**session, 'startsAt': iso(1), 'durationMin': 60, 'repeatWeeks': 3}})
    save()
    print(f'✅ سنتر الاختبار جاهز: {host}\n   {STATE}')


def show():
    if not os.path.exists(STATE):
        sys.exit('مفيش بيانات — شغّل setup')
    print(open(STATE, encoding='utf-8').read())


def cleanup():
    if not os.path.exists(STATE):
        print('مفيش حاجة تتمسح')
        return
    state = json.load(open(STATE, encoding='utf-8'))
    _, error = q('mutation{ deletePlatform { success } }', token=staff_token(), platform=state['platform'])
    if error:
        sys.exit(f'❌ ماتمسحتش {state["platform"]}: {error}')
    os.remove(STATE)
    print(f'🧹 اتمسحت {state["platform"]}')


if __name__ == '__main__':
    action = sys.argv[1] if len(sys.argv) > 1 else ''
    {'setup': setup, 'show': show, 'cleanup': cleanup}.get(action, lambda: sys.exit(__doc__))()
