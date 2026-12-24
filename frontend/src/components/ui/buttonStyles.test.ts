import { buttonStyles } from './buttonStyles'

describe('buttonStyles', () => {
  it('looks like a primary, medium button unless told otherwise', () => {
    expect(buttonStyles()).toBe(
      buttonStyles({ variant: 'primary', size: 'md' }),
    )
  })

  it('tells variants and sizes apart, on one shape', () => {
    const looks = [
      buttonStyles(),
      buttonStyles({ variant: 'secondary' }),
      buttonStyles({ variant: 'danger' }),
      buttonStyles({ size: 'sm' }),
      buttonStyles({ size: 'lg' }),
    ]

    expect(new Set(looks).size).toBe(looks.length)
    looks.forEach((look) => expect(look).toMatch(/font-display.*uppercase/))
  })
})
