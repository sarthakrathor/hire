// Copied into web only on the disposable Supabase runner.
import {test,expect} from '@playwright/test'
import {randomUUID} from 'node:crypto'
test('Account workspace with local email delivery',async({page,request})=>{
  test.setTimeout(150000)
  const origin='http://127.0.0.1:3000'
  const mailbox='http://127.0.0.1:54324'
  await page.setViewportSize({width:390,height:850})
  await page.goto(origin)
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click({timeout:5000})
  const email=randomUUID()+'@example.org'
  await click('Sign in')
  await page.getByLabel('Email address').fill(email)
  await click('Email me a sign-in link')
  await expect(page.getByRole('status')).toContainText('Check your email')
  let verify=''
  await expect.poll(async()=>{
    const messages=await request.get(mailbox+'/api/v1/messages')
    if(messages.ok()){
      const first=(await messages.json()).messages?.[0]
      if(!first)return false
      const m=await (await request.get(mailbox+'/api/v1/message/'+first.ID)).json()
      verify=m.HTML?.match(/href="([^"]+verify[^"]+)"/)?.[1]||''
    }else{
      const inbox=mailbox+'/api/v1/mailbox/'+email.split('@')[0]
      const first=(await (await request.get(inbox)).json())[0]
      if(!first)return false
      const m=await (await request.get(inbox+'/'+first.id)).json()
      verify=m.body.html.match(/href="([^"]+verify[^"]+)"/)?.[1]||''
    }
    return !!verify
  },{timeout:12000}).toBe(true)
  const url=new URL(verify.replaceAll('&amp;','&'))
  if(!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Unexpected test host')
  await page.goto(url.href)
  await expect(page.getByRole('button',{name:'My account'})).toBeVisible()
  const search=page.getByLabel('Search jobs')
  for (const [name,q] of [['SE','Software'],['FDE','Field Deployment'],['DE','Data Engineer']]){
    await click('Explore')
    await search.fill(q)
    await click('+ Save search')
    await page.getByLabel('Profile name').fill(name)
    await page.getByLabel('Preferred skills').fill('SQL')
    await page.getByLabel('My experience').fill('4')
    await click('Save profile')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await page.reload()
  await click('All matches')
  await expect(page.locator('.card')).toHaveCount(3)
  const bell=page.getByRole('button',{name:/Notifications/})
  await bell.click()
  await page.getByRole('checkbox',{name:'FDE'}).click()
  await expect(page.getByRole('checkbox',{name:'FDE'})).toBeEnabled()
  await expect(page.getByRole('checkbox',{name:'FDE'})).not.toBeChecked()
  await click('Start discovery demo')
  await expect(page.getByText('Demo complete')).toBeVisible({timeout:90000})
  await expect(bell).toContainText('4 unread')
  await expect(page.locator('.message')).toHaveCount(4)
  await page.reload()
  await expect(bell).toContainText('4 unread')
  await bell.click()
  await page.getByRole('link',{name:/Withdrawn.*Data Engineer/}).click()
  await expect(page.getByText('This opportunity is no longer available.')).toBeVisible()
  await expect(page.getByText('Preview application')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(bell).toContainText('3 unread')
  await click('Mark all as read')
  await expect(bell).toContainText('0 unread')
  await bell.click()
  await click('SE')
  await expect(search).toHaveValue('Software')
  await click('Edit profile')
  await page.getByLabel('Upload CV').setInputFiles({name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')})
  await expect(page.getByText('Private PDF uploaded.')).toBeVisible()
  const pending=page.waitForEvent('download')
  await click('Download PDF')
  expect((await pending).suggestedFilename()).toBe('hire-profile-1.pdf')
  page.on('dialog',dialog=>dialog.accept())
  await click('Remove PDF')
  await click('Delete profile')
  await expect(page.getByRole('button',{name:'SE',exact:true})).toHaveCount(0)
  await click('My account')
  await click('Sign out')
  await expect(page.getByRole('button',{name:'Sign in'})).toBeVisible()
  await expect(page.getByRole('button',{name:'FDE'})).toHaveCount(0)
})
