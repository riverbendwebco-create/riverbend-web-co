"""The Our Story page, in Ray's words (Dec 30, 2026). Paragraphs are split by blank lines; change the text here, then
run tools/build_backwater_site.py. In Loving Memory comes first at Ray's request. Ray's text had an unclear birth year
marked "remove before publication", so no birth year is shown until Ray gives one."""
import re

START = """Sometimes the things that change your life happen when you least expect them.

For us, it started with two strangers meeting at a Buffalo Wild Wings in Maryland.

Those two strangers were Kruz Kitelinger and Rayald Ally.

Coming from different backgrounds and different walks of life, neither of us knew that a simple encounter would eventually turn into a friendship, a business partnership and a brand that would become such a significant part of our lives.

Six months later, Ray reached back out to Kruz. A conversation turned into an idea, and that idea became Backwater Hat Co.

We had a vision of building something of our own. Something that represented the lifestyle we loved, the values we grew up with and the people we surrounded ourselves with.

We wanted to create something people would be proud to wear.

And somewhere along the way, Backwater became bigger than either of us could have imagined."""
KRUZ = """Born and raised in Wisconsin, Kruz grew up with an appreciation for the outdoors, country music, small-town values and the importance of family.

His journey eventually took him from Wisconsin to Nashville, Tennessee, and later to Maryland. Along the way, he built a following through social media, developed relationships within the country music industry and discovered his passion for entrepreneurship.

Kruz became the face behind Backwater, bringing people together, building relationships and sharing the brand with the world.

For Kruz, the greatest part of building Backwater has always been the people he's met along the way."""
RAY = """A United States Air Force veteran, Ray brings creativity, discipline and a commitment to detail to Backwater Hat Co.

As the creative mind behind the brand, Ray plays an integral role in developing the designs, products and visual identity that make Backwater recognizable.

From the smallest details in an embroidered logo to the development of an entirely new collection, Ray helps bring our ideas to life."""
DAD = """This is the part of our story that means the most to us.

During the early years of building Backwater Hat Co., Kruz's father, one of his biggest supporters, was diagnosed with Stage 4 cancer.

Everything changed.

The priorities that once seemed so important suddenly became small. Business meetings, product launches and sales goals took a backseat to something that could never be replaced.

Time.

Because of what we had built together, Kruz had the flexibility to be there for his father. Through appointments, treatments, difficult conversations and the everyday moments that became increasingly precious, he was able to dedicate himself to caring for his dad around the clock.

Something that started as a dream between two friends gave a son the opportunity to spend some of the most important months of his life with his father.

On January 6, 2026, Kruz lost his dad to cancer at just 52 years old.

He was a hardworking man who dedicated much of his life to serving his community, providing for his family and showing what it meant to take pride in your work.

His influence will forever be a part of Backwater Hat Co.

Today, we carry a responsibility that goes beyond growing a successful company. We want to build something that honors his memory, reflects the values he lived by and continues long after we're gone."""
LIFE = """Early mornings on the water.

Late nights down backroads.

Country music playing through the speakers, weekends at the lake, long days at work and evenings surrounded by the people who matter most.

That's the lifestyle behind Backwater Hat Co.

It's the hat sitting on the dashboard of your truck. The sweatshirt you grab before heading out on the boat. The shirt you wear to your favorite country concert.

It's the gear that finds its way into your everyday life and eventually becomes part of your favorite memories.

Every collection we create reflects a piece of that lifestyle.

From our signature hats and everyday apparel to our custom merchandise, we want everything carrying the Backwater name to feel like something you'd reach for time and time again."""
ROWS = [("Proud of what we stand for.", """As a veteran-owned and operated American small business, we're proud of the country we call home and the people who make it what it is.

We believe in hard work, keeping your word, taking care of your people and standing behind what you create.

We have a deep appreciation for our military, veterans, first responders, blue-collar workers, small-business owners and everyday Americans who get up each morning and put in the work.

These are the people who inspire our brand.

These are the people we build it for.

And these are the people we're proud to stand alongside."""),
("There's room for everyone at the table.", """One thing we've believed since the beginning is that another person's success doesn't take away from our own.

We don't look at every other hat company, clothing brand or small business as competition.

We see people chasing a dream, just like us.

We believe in shaking hands, building relationships, supporting other entrepreneurs and celebrating the people who are willing to take a chance on themselves.

That's also why we've expanded into custom hats and apparel for other businesses, organizations, teams and brands.

We know what it feels like to see your own logo on a finished product for the first time.

We want other people to experience that same feeling."""),
("The people make Backwater.", """Every order has a person behind it.

Every photo we're tagged in has a story behind it.

Every conversation, recommendation and returning customer has helped us build something that once existed only as an idea between two friends.

Whether you've followed us since the beginning, purchased your first hat, trusted us with your company's merchandise or simply shared one of our posts, you've played a part in our journey.

Our goal has always been simple.

Make people smile. Build genuine relationships. Create products people love. Give them something they're proud to represent.

And never forget the people who helped us get here.""")]
NEXT = """Our vision for Backwater extends far beyond where we are today.

We want to see Backwater at country music festivals, on boats across the country, in small-town businesses, at rodeos, on job sites and wherever life takes you.

We want to grow, introduce new collections, meet more of our customers face-to-face and create opportunities for the people around us.

Through every stage of that growth, we intend to stay true to the friendship, values and personal experiences that brought us here.

We started this company as two strangers who decided to take a chance on each other.

Today, we're building a legacy.

And we're grateful you're a part of it."""


JUMP = [('Our Story', 'our-story'), ('Founders', 'founders'), ('Legacy', 'legacy'), ('Lifestyle', 'lifestyle'), ('Values', 'values'), ('Community', 'community'), ('Our Future', 'our-future')]


def page(R, NEW, ARROW):
    """Nine sections in the order and look of Ray's nine pictures (Dec 30, 2026, kept in tools/backwater_story_art/)."""
    P = lambda t: ''.join(f'<p>{x}</p>' for x in t.split('\n\n'))
    cut = lambda t, n: ('\n\n'.join(t.split('\n\n')[:n]), '\n\n'.join(t.split('\n\n')[n:]))
    lead = lambda t: f'<p class="sit">{t.replace(chr(10) * 2, "<br>")}</p>'
    tag = lambda t: f'<p class="stag"><i></i>{t}</p>'
    pic = lambda n, alt: f'<img class="spic" src="{R}img/{n}.webp" alt="{alt}" width="1076" height="1216" loading="lazy">'
    (dad1, dad2), (life1, life2), (proud1, proud2), (ppl1, ppl2) = cut(DAD, 1), cut(LIFE, 2), cut(ROWS[0][1], 3), cut(ROWS[2][1], 2)
    out = f'''<div class="story3"><section class="sdadtop"><picture><source media="(max-width:900px)" srcset="{R}img/story-lake-phone.webp"><img class="slake" src="{R}img/story-lake.webp" alt="An empty wooden chair on a dock, facing a misty lake" width="2696" height="1252"></picture><div class="sin"><div class="smem">{tag('In Loving Memory')}<h2>For my dad.</h2><div class="sjoe"><img src="{R}img/story-joe-v1.webp" alt="Two men smiling together at a restaurant table, a photo shared in memory of Joe Kitelinger" width="206" height="206"><div><p class="sname">Joe Kitelinger</p>{tag('January 6, 2026')}</div></div><p class="sit">To the man who believed in us, supported us and gave us another reason to keep going.</p><p class="sit">Your work ethic lives in what we build.<br>Your memory lives in what we do.<br>Your legacy lives in what we leave behind.</p><p class="shand">Forever a part of Backwater.</p></div></div></section>
<nav class="sjump" aria-label="Our Story sections">{''.join(f'<a href="#{i}">{t}</a>' for t, i in JUMP)}</nav>
<section id="our-story" class="sec"><div class="smid"><h1>Our Story</h1><p class="sit">Two strangers. One vision. A legacy worth building.</p><p class="stag">Veteran Owned &amp; Operated. Country Inspired. Built on Friendship.</p></div><div class="stwo">{pic('story-hat', 'A black Backwater Hat Co. rope hat on a dock beside the river at sunset')}<div>{tag('Our Beginning')}<h2>It all started at Buffalo Wild Wings.</h2>{P(START)}</div></div></section>
<section id="founders" class="sec"><div class="smid"><p class="stag">Co-Founders</p><h2>The two behind Backwater.</h2></div><div class="stwo"><div><h3>Kruz Kitelinger</h3>{tag('Co-Founder | Brand &amp; Community')}{P(KRUZ)}</div><div><h3>Rayald Ally</h3>{tag('Co-Founder | Creative Director | U.S. Air Force Veteran')}{P(RAY)}</div></div><p class="sit smid sbig">Together, we bring two different perspectives to one shared vision. <br>Build something we can both be proud of.</p></section>
<section id="legacy" class="sec lite"><div class="sbar">{tag('Our Legacy')}<h2>When Backwater became personal.</h2>{lead(dad1)}{P(dad2).replace('<p>Time.</p>', '<p class="shand">Time.</p>')}</div><figure class="smid"><blockquote class="sit">“Backwater gave me something money could never buy. More time with my dad. And for that alone, everything we've put into this company will always be worth it.”</blockquote><figcaption class="stag"><i></i>Kruz Kitelinger, Co-Founder</figcaption></figure></section>
<section id="lifestyle" class="sec"><div class="stwo flip"><div>{tag('Country Inspired')}<h2>Built for the life we live.</h2>{lead(life1)}{P(life2)}<p class="shand">River mornings. Backroad nights.</p></div>{pic('story-concert', 'Two friends in black mesh back hats watching an outdoor country concert at sunset')}</div></section>
<section id="values" class="sec"><div class="smid snar"><p class="stag">Veteran Owned &amp; Operated</p><h2>{ROWS[0][0]}</h2>{P(proud1)}{lead(proud2)}</div></section>
<section id="small-business" class="sec"><div class="stwo">{pic('story-patch', 'Hands setting a leather Backwater Hat Co. patch on a black hat')}<div>{tag('Small Business')}<h2>{ROWS[1][0]}</h2>{P(ROWS[1][1])}</div></div></section>
<section id="community" class="sec lite"><div class="stwo"><div>{tag('Our Community')}<h2>{ROWS[2][0]}</h2>{P(ppl1).replace('<p>', '<p class="sit">')}</div><div>{P(ppl2)}</div></div></section>
<section id="our-future" class="sec"><div class="smid snar"><p class="stag">Looking Ahead</p><h2>We're just getting started.</h2>{P(NEXT)}<p class="sit">Welcome to the Backwater family.</p><p class="shand">Kruz Kitelinger &amp; Rayald Ally</p><p class="stag">Co-Founders, Backwater Hat Co.</p><div class="sbtn"><a href="{NEW}collections/all">Shop the collection</a><a href="{NEW}pages/hats-for-companies">Brand your gear</a></div></div></section></div>'''
    return re.sub(r"(?<=\w)'(?=\w)", '’', out)
