import { atelierPage } from '@binafold/payload-atelier/next'
import config from '@payload-config'

const { default: Page, generateMetadata } = atelierPage(config)
export default Page
export { generateMetadata }
